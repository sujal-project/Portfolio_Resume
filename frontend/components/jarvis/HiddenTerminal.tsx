'use client';

/**
 * HiddenTerminal
 * ----------------
 * An unlinked, client-side entry point that opens a voice-command panel on top
 * of the public portfolio. It is reached only by:
 *   1. Typing a secret phrase anywhere on the page (no input focus needed), OR
 *   2. Triple-clicking the element with data-jarvis-logo (e.g. your name/logo).
 *
 * This is a convenience shortcut for YOU, not a security boundary by itself —
 * real authentication is the voice-biometric check on the server. Earlier
 * versions of this file only sent the browser's speech-to-text transcript,
 * never the underlying audio, so the biometric check had nothing to verify
 * against on this path. It now records the actual mic audio via
 * MediaRecorder alongside the transcript and sends both — the server
 * genuinely checks your voiceprint here now (see cloud-server/app.py's
 * /command route), matching Section 17/19's "Gatekeeper" step for real.
 */
import { useEffect, useRef, useState } from 'react';
import Panels from './Panels';
import { isMobileBrowser, pickMimeType, rmsLevel, SilenceDetector } from './audioCapture';
import type { Verdict } from './audioCapture';
import './jarvis.css';

// The secret phrase comes from a Vercel setting (NEXT_PUBLIC_JARVIS_PHRASE) so it is never written in the code.
// If it is not set, only the triple-click on your name opens the terminal.
const SECRET_PHRASE = (process.env.NEXT_PUBLIC_JARVIS_PHRASE || '').toLowerCase();
const TAP_WINDOW_MS = 1500;
const TAP_COUNT_REQUIRED = 3;

export default function HiddenTerminal() {
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [reply, setReply] = useState('');
  const [panel, setPanel] = useState<any>(null);   // dashboard / logs / chart returned by the brain
  const [light, setLight] = useState(false);       // dashboard theme
  const typedBuffer = useRef('');
  const tapTimes = useRef<number[]>([]);
  const audioChunksRef = useRef<Blob[]>([]);
  const stopRef = useRef<(() => void) | null>(null);      // set while an audio-only recording is running

  useEffect(() => {
    function onKeydown(e: KeyboardEvent) {
      if (!SECRET_PHRASE || e.key.length !== 1) return;
      typedBuffer.current = (typedBuffer.current + e.key).slice(-SECRET_PHRASE.length);
      if (typedBuffer.current.toLowerCase() === SECRET_PHRASE) {
        typedBuffer.current = '';
        openPanel();
      }
    }
    window.addEventListener('keydown', onKeydown);
    return () => window.removeEventListener('keydown', onKeydown);
  }, []);

  useEffect(() => {
    // Listens on the whole page. The trigger is your name link in the top bar (the link that points to #top), so no change to the portfolio code is needed.
    function onClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target || !target.closest || !target.closest('[data-jarvis-logo], a[href="#top"]')) return;
      const now = Date.now();
      tapTimes.current = [...tapTimes.current, now].filter((t) => now - t < TAP_WINDOW_MS);
      if (tapTimes.current.length >= TAP_COUNT_REQUIRED) {
        tapTimes.current = [];
        openPanel();
      }
    }
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  function openPanel() {
    setOpen(true);
    fetch('/api/log', { method: 'POST', body: JSON.stringify({ event: 'panel_open' }) }).catch(() => {});
  }

  // Phones (and any browser without speech-to-text) record ONLY the audio and the server transcribes it. A phone lets just one
  // thing hold the microphone, so running the browser's speech-to-text next to the recorder failed instantly there
  // (the mic flashed green for half a second, then nothing).
  async function recordAudioOnly() {
    setListening(true);
    setTranscript('');
    setReply('Listening… speak, then pause. Tap the mic again to stop.');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setReply('Microphone access was blocked. Allow the microphone for this site in your browser settings, then try again.');
      setListening(false);
      return;
    }
    const mimeType = pickMimeType((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t));
    let recorder: MediaRecorder;
    try {
      recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      setReply('This browser cannot record audio.');
      setListening(false);
      return;
    }
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const detector = new SilenceDetector({}, performance.now());
    let timer: ReturnType<typeof setInterval> | null = null;
    let audioCtx: AudioContext | null = null;
    let finished = false;

    const finish = (send: boolean) => {
      if (finished) return;
      finished = true;
      stopRef.current = null;
      if (timer) clearInterval(timer);
      try {
        audioCtx?.close();
      } catch {
        /* ignore */
      }
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setListening(false);
        if (!send) {
          setReply("I didn't hear anything. Tap the mic and start speaking right away.");
          return;
        }
        const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || 'audio/webm' });
        if (blob.size < 1500) {
          setReply('That was too short. Tap the mic and say the whole command.');
          return;
        }
        setTranscript('🎤 voice command');
        await sendCommand('', await blobToBase64(blob));
      };
      if (recorder.state !== 'inactive') {
        recorder.stop();
      } else {
        stream.getTracks().forEach((t) => t.stop());
        setListening(false);
      }
    };
    stopRef.current = () => finish(true);           // tapping the mic again = "I am done, send it"

    // A level meter decides when you have finished speaking. Without one, the time limit stops the recording.
    const AudioCtx = (window as any).AudioContext || (window as any).webkitAudioContext;
    let analyser: AnalyserNode | null = null;
    if (AudioCtx) {
      try {
        audioCtx = new AudioCtx() as AudioContext;
        const source = audioCtx.createMediaStreamSource(stream);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);
      } catch {
        analyser = null;
      }
    }
    const buffer = new Float32Array(1024);
    recorder.start();
    timer = setInterval(() => {
      let verdict: Verdict;
      if (analyser) {
        analyser.getFloatTimeDomainData(buffer);
        verdict = detector.update(rmsLevel(buffer), performance.now());
      } else {
        verdict = detector.update(1, performance.now());
      }
      if (verdict === 'stop') finish(true);
      else if (verdict === 'nothing') finish(false);
    }, 100);
  }

  async function startListening() {
    if (stopRef.current) {          // a second tap stops a recording that is in progress
      stopRef.current();
      return;
    }
    if (listening) return;

    const SpeechRecognitionCtor =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionCtor || isMobileBrowser(navigator.userAgent, navigator.maxTouchPoints, navigator.platform)) {
      await recordAudioOnly();
      return;
    }

    setListening(true);
    setTranscript('');
    setReply('');

    // Desktop: record raw audio in parallel with the browser's transcription — this is the piece that lets the server
    // run a real voiceprint check against the exact words you said.
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setReply('Microphone access was blocked. Allow the microphone for this site in your browser settings, then try again.');
      setListening(false);
      return;
    }
    audioChunksRef.current = [];
    const recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
    recorder.start();

    const recognizer = new SpeechRecognitionCtor();
    recognizer.lang = 'en-US';
    recognizer.interimResults = false;
    recognizer.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      setTranscript(text);
      setListening(false);
      recorder.stop();
      stream.getTracks().forEach((t) => t.stop());
      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const audioBase64 = await blobToBase64(audioBlob);
        await sendCommand(text, audioBase64);
      };
    };
    recognizer.onerror = (event: any) => {
      setListening(false);
      if (recorder.state !== 'inactive') recorder.stop();
      stream.getTracks().forEach((t) => t.stop());
      const code = event && event.error;
      if (code === 'audio-capture' || code === 'aborted' || code === 'service-not-allowed') {
        void recordAudioOnly();       // the microphone cannot be shared here: record only, the server transcribes
        return;
      }
      setReply(
        code === 'no-speech' ? "I didn't hear anything. Tap the mic and try again."
        : code === 'not-allowed' ? 'Microphone access was blocked. Allow the microphone for this site in your browser settings.'
        : `Speech recognition failed (${code || 'unknown'}). Tap the mic and try again.`
      );
    };
    recognizer.onend = () => {
      if (!stopRef.current) setListening(false);
      // If nothing was heard, release the microphone (otherwise the browser keeps showing it as "in use").
      if (recorder.state !== 'inactive') recorder.stop();
      stream.getTracks().forEach((t) => t.stop());
    };
    recognizer.start();
  }

  function blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]); // strip the data: URL prefix
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function sendCommand(text: string, audioBase64: string) {
    setReply('Verifying and processing…');
    try {
      const res = await fetch('/api/log', {
        method: 'POST',
        body: JSON.stringify({ event: 'command', text, audio_base64: audioBase64 })
      });
      const data = await res.json();
      // A recording-only command (phones): the server says what it understood, so you see your words like on the laptop.
      if (typeof data.heard === 'string' && data.heard) setTranscript(data.heard);
      setReply(data.reply || 'No response from server.');
      const ui = data.ui;
      if (ui) {
        if (ui.type === 'hide' || ui.type === 'close') {
          // "Go back to the resume" / "log me out": clear everything shown, then close.
          setTimeout(() => { setPanel(null); setTranscript(''); setReply(''); setOpen(false); }, 1800);
        } else if (ui.type === 'theme_toggle') {
          setLight((l) => !l);
        } else {
          setPanel(ui);
        }
      }
      if (data.audio_base64) playReply(data.audio_base64);

      // "Polite but firm defenses": on a failed voice check, show the cold,
      // formal rejection, then shut the terminal down — not an instant
      // vanish, since the person should actually see/hear the denial
      // first, but it closes itself rather than sitting open afterward.
      if (res.status === 403) {
        setTimeout(() => setOpen(false), 2500);
      }
    } catch (err) {
      setReply('Could not reach Jarvis. Is the cloud server online?');
    }
  }

  function playReply(audioBase64: string) {
    // Kokoro-82M outputs WAV, not MP3 (Edge-TTS's format) — updated accordingly.
    const audio = new Audio(`data:audio/wav;base64,${audioBase64}`);
    audio.play().catch(() => {
      // Autoplay can be blocked before any user gesture on some browsers —
      // the text reply is already shown either way.
    });
  }

  if (!open) return null;

  return (
    <div className={`jv-terminal ${light ? 'jv-light' : ''}`}>
      <pre>
        {'> JARVIS TERMINAL\n'}
        {transcript && `you: ${transcript}\n`}
        {reply && `jarvis: ${reply}`}
      </pre>
      <Panels ui={panel} />
      <button
        className={`jv-mic-btn ${listening ? 'jv-listening' : ''}`}
        onClick={startListening}
        aria-label="Start voice command"
      >
        🎙
      </button>
      <button style={{ marginTop: 12, opacity: 0.6 }} onClick={() => setOpen(false)}>
        close
      </button>
    </div>
  );
}
