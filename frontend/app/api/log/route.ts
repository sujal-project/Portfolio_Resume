/**
 * Server-side proxy endpoint.
 *
 * The browser never talks to Render or AWS directly — it only calls this
 * Next.js API route, which runs on Vercel's servers and forwards the
 * request onward. This keeps RENDER_PROXY_URL and GATEWAY_SHARED_SECRET
 * out of the client bundle entirely (they're read from process.env on the
 * server only, never passed to the component).
 *
 * Abuse limits (added): every visitor is rate-limited per IP, the body is
 * validated and size-capped, and only the fields the brain needs are
 * forwarded. Each FAILED voice check makes the laptop take a webcam photo
 * and screenshot, so unlimited attempts from the internet would be a way to
 * spam those and to lock the portal. The brain throttles that response too.
 */
import { NextRequest, NextResponse } from 'next/server';

// Replies can take a while (AI calls + voice synthesis). Vercel's default
// limit is short; allow up to 60 s (the maximum on the free plan).
export const maxDuration = 60;

// Pasted URLs often end with "/" or a space; "https://x.onrender.com//relay" would fail.
function cleanBase(u: string): string {
  return u.trim().replace(/\/+$/, '');
}

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 10; // per IP, per minute
const MAX_TEXT_CHARS = 500;
const MAX_AUDIO_CHARS = 3_000_000; // ~2.2 MB of audio once base64-decoded

// In-memory, per server instance. Vercel may run several instances, so this
// is a best-effort brake, not a hard guarantee — the brain has its own
// lockout and throttle behind it.
const hits = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) {
      if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
    }
  }
  return recent.length > MAX_REQUESTS_PER_WINDOW;
}

function clientIp(req: NextRequest): string {
  // x-forwarded-for can list several hops; the first one is the visitor.
  return (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim() || 'unknown';
}

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { reply: 'Too many attempts. Slow down.' },
      { status: 429, headers: { 'Retry-After': '60' } }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ reply: 'Bad request.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ reply: 'Bad request.' }, { status: 400 });
  }

  // Where the visitor is, as far as Vercel can tell (country/city from its edge network).
  const country = req.headers.get('x-vercel-ip-country') || '';
  const city = decodeURIComponent(req.headers.get('x-vercel-ip-city') || '');
  const geo = [country, city].filter(Boolean).join('/');

  // The "panel opened" ping: tell the brain (it logs it, and alerts you if "watch the portal" is on).
  if (body.event === 'panel_open') {
    const url = process.env.RENDER_PROXY_URL;
    const sec = process.env.GATEWAY_SHARED_SECRET;
    if (url && sec) {
      // We WAIT for this (max 8 s). On Vercel a function can be frozen the moment it replies, which would silently
      // drop an un-awaited request. It also wakes the sleeping Render service while you start speaking.
      // The browser does not wait for this reply, so a slow or failed ping costs nothing.
      try {
        await fetch(`${cleanBase(url)}/event`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Gateway-Secret': sec },
          body: JSON.stringify({ geo, client_ip_hash: hashIp(ip) }),
          signal: AbortSignal.timeout(8000)
        });
      } catch {
        /* ignore */
      }
    }
    return NextResponse.json({ ok: true });
  }

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const audio = typeof body.audio_base64 === 'string' ? body.audio_base64 : '';
  // Text from the browser's speech-to-text, OR a recording alone (phones: the server transcribes it itself).
  if ((!text && audio.length < 2000) || text.length > MAX_TEXT_CHARS || audio.length > MAX_AUDIO_CHARS) {
    return NextResponse.json({ reply: 'Bad request.' }, { status: 400 });
  }

  const renderUrl = process.env.RENDER_PROXY_URL;
  const secret = process.env.GATEWAY_SHARED_SECRET;

  if (!renderUrl || !secret) {
    return NextResponse.json(
      { reply: 'Gateway is not configured. Set RENDER_PROXY_URL and GATEWAY_SHARED_SECRET.' },
      { status: 500 }
    );
  }

  try {
    const upstream = await fetch(`${cleanBase(renderUrl)}/relay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Gateway-Secret': secret
      },
      // Only these fields are forwarded — nothing else from the browser.
      body: JSON.stringify({
        text,
        audio_base64: audio || undefined,
        source: 'web-portal',
        geo,
        client_ip_hash: hashIp(ip)
      }),
      // Answer with our own clean message before Vercel's 60 s limit would cut us off with an HTML error page.
      signal: AbortSignal.timeout(55000)
    });
    const data = await upstream.json();
    return NextResponse.json(data, { status: upstream.status });
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      return NextResponse.json({ reply: 'Jarvis took too long to answer. Please try again.' }, { status: 504 });
    }
    return NextResponse.json({ reply: 'Upstream relay unreachable.' }, { status: 502 });
  }
}

// Store only a hash of the visitor IP in the audit ledger, not the raw address.
function hashIp(ip: string): string {
  let hash = 0;
  for (let i = 0; i < ip.length; i++) {
    hash = (hash * 31 + ip.charCodeAt(i)) >>> 0;
  }
  return hash.toString(16);
}
