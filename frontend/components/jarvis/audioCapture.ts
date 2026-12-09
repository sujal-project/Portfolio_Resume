/**
 * The pure, testable parts of the hidden terminal's microphone logic (no browser objects in here).
 *
 *  isMobileBrowser  phones let only ONE thing hold the microphone, so there the terminal records audio only
 *  pickMimeType     the recording format this browser supports (Chrome: webm, iPhone Safari: mp4)
 *  rmsLevel         how loud a short stretch of audio is (0 to 1)
 *  SilenceDetector  decides when you have finished speaking, so you do not have to tap again
 */

export function isMobileBrowser(userAgent: string, maxTouchPoints = 0, platform = ''): boolean {
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(userAgent)) return true;
  return /Mac/i.test(platform) && maxTouchPoints > 1;       // iPadOS pretends to be a Mac but has a touch screen
}

export function pickMimeType(isSupported: (type: string) => boolean): string {
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return candidates.find((t) => isSupported(t)) || '';
}

export function rmsLevel(samples: ArrayLike<number>): number {
  if (!samples.length) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

export type Verdict = 'continue' | 'stop' | 'nothing';

export interface SilenceOptions {
  calibrationMs?: number;   // first moments: measure the room noise
  minSpeech?: number;       // never treat anything quieter than this as speech
  noiseFactor?: number;     // speech must be this many times louder than the room
  maxNoise?: number;        // the room is never assumed louder than this (so speaking at once is not mistaken for noise)
  quietMs?: number;         // this long of quiet after speech = finished
  minMs?: number;           // never stop sooner than this
  maxMs?: number;           // hard limit
  noSpeechMs?: number;      // give up if nothing was said by now
}

export class SilenceDetector {
  private readonly o: Required<SilenceOptions>;
  private noise = 0;
  private spoke = false;
  private quietSince: number | null = null;
  private readonly startedAt: number;

  constructor(options: SilenceOptions = {}, startedAt = 0) {
    this.startedAt = startedAt;
    this.o = { calibrationMs: 300, minSpeech: 0.03, noiseFactor: 3, maxNoise: 0.04, quietMs: 1300, minMs: 800, maxMs: 9000, noSpeechMs: 6000, ...options };
  }

  get heardSpeech(): boolean {
    return this.spoke;
  }

  /** Feed one loudness reading (0 to 1) with the current time in ms. */
  update(level: number, now: number): Verdict {
    const elapsed = now - this.startedAt;
    if (elapsed >= this.o.maxMs) return 'stop';
    if (elapsed < this.o.calibrationMs) {
      this.noise = Math.min(Math.max(this.noise, level), this.o.maxNoise);
      return 'continue';
    }
    const speechLevel = Math.max(this.o.minSpeech, this.noise * this.o.noiseFactor);
    if (level >= speechLevel) {
      this.spoke = true;
      this.quietSince = null;
    } else if (this.spoke && this.quietSince === null) {
      this.quietSince = now;
    }
    if (this.spoke && this.quietSince !== null && now - this.quietSince >= this.o.quietMs && elapsed >= this.o.minMs) return 'stop';
    if (!this.spoke && elapsed >= this.o.noSpeechMs) return 'nothing';
    return 'continue';
  }
}
