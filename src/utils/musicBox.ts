/**
 * Pure Web Audio API Music-Box Lullaby Synthesizer.
 * Plays a gentle, dreamy looping Happy Birthday melody with warm bell
 * harmonics — works offline with zero broken external MP3 links.
 */

interface NoteStep {
  freq: number;
  beats: number;
}

// Notes in Hz (F Major — warm, soft, music-box register)
const N = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
};

const MELODY: NoteStep[] = [
  // Happy birthday to you
  { freq: N.C4, beats: 0.75 },
  { freq: N.C4, beats: 0.25 },
  { freq: N.D4, beats: 1 },
  { freq: N.C4, beats: 1 },
  { freq: N.F4, beats: 1 },
  { freq: N.E4, beats: 2 },
  // Happy birthday to you
  { freq: N.C4, beats: 0.75 },
  { freq: N.C4, beats: 0.25 },
  { freq: N.D4, beats: 1 },
  { freq: N.C4, beats: 1 },
  { freq: N.G4, beats: 1 },
  { freq: N.F4, beats: 2 },
  // Happy birthday dear friend
  { freq: N.C4, beats: 0.75 },
  { freq: N.C4, beats: 0.25 },
  { freq: N.C5, beats: 1 },
  { freq: N.A4, beats: 1 },
  { freq: N.F4, beats: 1 },
  { freq: N.E4, beats: 1 },
  { freq: N.D4, beats: 2 },
  // Happy birthday to you
  { freq: N.Bb4, beats: 0.75 },
  { freq: N.Bb4, beats: 0.25 },
  { freq: N.A4, beats: 1 },
  { freq: N.F4, beats: 1 },
  { freq: N.G4, beats: 1 },
  { freq: N.F4, beats: 2.5 },
  // gentle pause before looping
  { freq: 0, beats: 1.5 },
];

class MusicBoxPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timer: number | null = null;
  private stepIndex = 0;
  private isPlaying = false;
  private volume = 0.45;
  private bpm = 98;

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.28;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private playChime(freq: number, durationSec: number) {
    if (!this.ctx || !this.masterGain || freq <= 0) return;
    const now = this.ctx.currentTime;

    // Primary music-box sine tine
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 2, now);

    // Subtle bell overtone for magical twinkle
    const harmonic = this.ctx.createOscillator();
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 4, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.75, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(1.2, durationSec * 1.9));

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(0.16, now);
    harmGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.45);

    osc.connect(env);
    harmonic.connect(harmGain);
    harmGain.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    harmonic.start(now);
    const stopAt = now + Math.max(1.4, durationSec * 2.1);
    osc.stop(stopAt);
    harmonic.stop(stopAt);
  }

  private scheduleNext = () => {
    if (!this.isPlaying) return;
    const step = MELODY[this.stepIndex % MELODY.length];
    const beatMs = (60 / this.bpm) * 1000;
    const durationMs = step.beats * beatMs;

    if (step.freq > 0) {
      this.playChime(step.freq, durationMs / 1000);
    }

    this.stepIndex = (this.stepIndex + 1) % MELODY.length;
    this.timer = window.setTimeout(this.scheduleNext, durationMs);
  };

  start(volume = 0.45) {
    this.setVolume(volume);
    if (this.isPlaying) return;
    this.ensureContext();
    this.isPlaying = true;
    this.scheduleNext();
  }

  stop() {
    this.isPlaying = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => {});
    }
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.28, this.ctx.currentTime, 0.08);
    }
  }

  getPlaying(): boolean {
    return this.isPlaying;
  }
}

export const musicBoxPlayer = new MusicBoxPlayer();
