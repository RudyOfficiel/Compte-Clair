export type SoundName =
  | 'income'
  | 'expense'
  | 'savings'
  | 'goal'
  | 'warning'
  | 'delete'
  | 'lock'
  | 'unlock';

interface Note {
  freq: number;
  delay: number;
  duration: number;
  gain: number;
  type: OscillatorType;
}

const SOUND_PATTERNS: Record<SoundName, Note[]> = {
  // Two soft, rising notes: money in.
  income: [
    { freq: 523.25, delay: 0, duration: 0.16, gain: 0.2, type: 'triangle' },
    { freq: 659.25, delay: 0.09, duration: 0.2, gain: 0.18, type: 'triangle' },
    { freq: 783.99, delay: 0.18, duration: 0.24, gain: 0.12, type: 'sine' },
  ],
  // One low, muted note: money out. Noticeable, never harsh.
  expense: [
    { freq: 329.63, delay: 0, duration: 0.14, gain: 0.16, type: 'sine' },
    { freq: 246.94, delay: 0.08, duration: 0.18, gain: 0.14, type: 'sine' },
  ],
  savings: [
    { freq: 587.33, delay: 0, duration: 0.16, gain: 0.17, type: 'sine' },
    { freq: 783.99, delay: 0.08, duration: 0.18, gain: 0.15, type: 'sine' },
    { freq: 987.77, delay: 0.16, duration: 0.24, gain: 0.11, type: 'sine' },
  ],
  goal: [
    { freq: 523.25, delay: 0, duration: 0.18, gain: 0.18, type: 'triangle' },
    { freq: 659.25, delay: 0.09, duration: 0.18, gain: 0.17, type: 'triangle' },
    { freq: 783.99, delay: 0.18, duration: 0.2, gain: 0.15, type: 'triangle' },
    { freq: 1046.5, delay: 0.28, duration: 0.34, gain: 0.13, type: 'sine' },
  ],
  warning: [
    { freq: 293.66, delay: 0, duration: 0.16, gain: 0.16, type: 'triangle' },
    { freq: 220, delay: 0.12, duration: 0.22, gain: 0.15, type: 'triangle' },
  ],
  delete: [
    { freq: 246.94, delay: 0, duration: 0.12, gain: 0.14, type: 'sine' },
    { freq: 185, delay: 0.07, duration: 0.18, gain: 0.12, type: 'sine' },
  ],
  lock: [
    { freq: 392, delay: 0, duration: 0.14, gain: 0.14, type: 'sine' },
    { freq: 329.63, delay: 0.09, duration: 0.18, gain: 0.12, type: 'sine' },
  ],
  unlock: [
    { freq: 392, delay: 0, duration: 0.14, gain: 0.14, type: 'sine' },
    { freq: 523.25, delay: 0.09, duration: 0.2, gain: 0.13, type: 'sine' },
  ],
};

let audioContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioContext) return audioContext;
  const AudioCtor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  try {
    audioContext = new AudioCtor();
  } catch {
    audioContext = null;
  }
  return audioContext;
}

export function playSound(name: SoundName, enabled: boolean, volume: number): void {
  if (!enabled || volume <= 0) return;
  const ctx = getContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime + 0.01;
    const master = Math.max(0, Math.min(1, volume)) * 0.62;

    for (const note of SOUND_PATTERNS[name]) {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + note.delay;
      const end = start + note.duration;

      oscillator.type = note.type;
      oscillator.frequency.setValueAtTime(note.freq, start);
      oscillator.detune.setValueAtTime(0, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, note.gain * master), start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(end + 0.03);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    }
  } catch {
    // Sound is a comfort feature; never block the interface if audio is unavailable.
  }
}

export function unlockAudioContext(): void {
  const ctx = getContext();
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

export const SOUND_NAMES: SoundName[] = [
  'income',
  'expense',
  'savings',
  'goal',
  'warning',
  'delete',
  'lock',
  'unlock',
];
