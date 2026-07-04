/**
 * retro sound synthesis engine using Web Audio API
 */
import { Settings } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private settings: Settings = {
    musicVolume: 60,
    soundVolume: 70,
    fullscreen: false,
    language: 'EN',
  };

  private activeSequencer: number | null = null;
  private currentBpm: number = 100;
  private currentNotes: number[] = [];
  private currentNoteIndex: number = 0;
  private isMusicPlaying: boolean = false;
  private musicGainNode: GainNode | null = null;

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.warn('Web Audio API not supported', e);
    }
  }

  setSettings(settings: Settings) {
    this.settings = settings;
    if (this.musicGainNode && this.ctx) {
      this.musicGainNode.gain.setValueAtTime(
        (this.settings.musicVolume / 100) * 0.15,
        this.ctx.currentTime
      );
    }
  }

  private getSoundVolume(): number {
    return this.settings.soundVolume / 100;
  }

  private getMusicVolume(): number {
    return this.settings.musicVolume / 100;
  }

  // Create a buffer of white noise for explosions and wind
  private createNoiseBuffer(): AudioBuffer {
    if (!this.ctx) throw new Error('No context');
    const bufferSize = this.ctx.sampleRate * 1.5; // 1.5 seconds
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  // Plays a synth sound with a frequency envelope
  playSynth({
    frequencyStart,
    frequencyEnd,
    duration,
    type = 'triangle' as OscillatorType,
    volume = 0.5,
    detune = 0,
    harmonics = false,
  }: {
    frequencyStart: number;
    frequencyEnd: number;
    duration: number;
    type?: OscillatorType;
    volume?: number;
    detune?: number;
    harmonics?: boolean;
  }) {
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequencyStart, now);
    osc.frequency.exponentialRampToValueAtTime(frequencyEnd, now + duration);
    if (detune) {
      osc.detune.setValueAtTime(detune, now);
    }

    gain.gain.setValueAtTime(volume * this.getSoundVolume(), now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);

    if (harmonics && type === 'sawtooth') {
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(frequencyStart * 1.5, now);
      osc2.frequency.exponentialRampToValueAtTime(frequencyEnd * 1.5, now + duration);
      gain2.gain.setValueAtTime(volume * 0.3 * this.getSoundVolume(), now);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + duration);
      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(now);
      osc2.stop(now + duration);
    }
  }

  // Sound effects
  playWalk() {
    // Soft, low-pitched thuds for footsteps
    this.playSynth({
      frequencyStart: 90,
      frequencyEnd: 40,
      duration: 0.1,
      type: 'triangle',
      volume: 0.15,
    });
  }

  playSwing() {
    // Air swoosh (frequency sweeps down quickly, triangle/sine)
    this.playSynth({
      frequencyStart: 600,
      frequencyEnd: 150,
      duration: 0.15,
      type: 'triangle',
      volume: 0.3,
    });
  }

  playHit() {
    // Solid organic strike
    this.playSynth({
      frequencyStart: 180,
      frequencyEnd: 60,
      duration: 0.12,
      type: 'sawtooth',
      volume: 0.4,
    });
    // Add noise click
    this.playSynth({
      frequencyStart: 2000,
      frequencyEnd: 100,
      duration: 0.05,
      type: 'triangle',
      volume: 0.2,
    });
  }

  playEnemyHit() {
    // Shorter metallic or squishy click
    this.playSynth({
      frequencyStart: 450,
      frequencyEnd: 120,
      duration: 0.1,
      type: 'sawtooth',
      volume: 0.3,
    });
  }

  playCoin() {
    // Classic 8-bit coin sound: high dual pitch
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    
    // First tone (B5)
    this.playSynth({
      frequencyStart: 987.77, // B5
      frequencyEnd: 987.77,
      duration: 0.08,
      type: 'sine',
      volume: 0.25,
    });
    // Second tone (E6) starting slightly later
    setTimeout(() => {
      this.playSynth({
        frequencyStart: 1318.51, // E6
        frequencyEnd: 1318.51,
        duration: 0.25,
        type: 'sine',
        volume: 0.25,
      });
    }, 80);
  }

  playPotion() {
    // Bubbling rising magic notes
    this.init();
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C chord arpeggio
    notes.forEach((freq, index) => {
      setTimeout(() => {
        this.playSynth({
          frequencyStart: freq,
          frequencyEnd: freq * 1.05,
          duration: 0.12,
          type: 'triangle',
          volume: 0.25,
        });
      }, index * 45);
    });
  }

  playUnlock() {
    // Double mechanical click
    this.playSynth({
      frequencyStart: 1200,
      frequencyEnd: 300,
      duration: 0.08,
      type: 'square',
      volume: 0.2,
    });
    setTimeout(() => {
      this.playSynth({
        frequencyStart: 800,
        frequencyEnd: 200,
        duration: 0.1,
        type: 'square',
        volume: 0.25,
      });
    }, 70);
  }

  playChestOpen() {
    // Creaking wood plus a sparkle
    this.playSynth({
      frequencyStart: 150,
      frequencyEnd: 80,
      duration: 0.3,
      type: 'sawtooth',
      volume: 0.2,
    });
    // Magical chime
    const scale = [523.25, 659.25, 783.99, 1046.50];
    scale.forEach((freq, idx) => {
      setTimeout(() => {
        this.playSynth({
          frequencyStart: freq,
          frequencyEnd: freq,
          duration: 0.2,
          type: 'sine',
          volume: 0.15,
        });
      }, 100 + idx * 60);
    });
  }

  playBombFuse() {
    // Continuous hissing sizzle
    this.playSynth({
      frequencyStart: 3000,
      frequencyEnd: 2000,
      duration: 0.2,
      type: 'triangle',
      volume: 0.15,
    });
  }

  playExplosion() {
    // Powerful white noise and low rumble
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer();

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.exponentialRampToValueAtTime(10, now + 1.2);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.6 * this.getSoundVolume(), now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 1.2);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start(now);
      noise.stop(now + 1.2);

      // Low sub bass kick
      this.playSynth({
        frequencyStart: 160,
        frequencyEnd: 20,
        duration: 0.8,
        type: 'sawtooth',
        volume: 0.8,
      });
    } catch (e) {
      // Fallback
      this.playSynth({
        frequencyStart: 200,
        frequencyEnd: 30,
        duration: 0.8,
        type: 'sawtooth',
        volume: 0.7,
      });
    }
  }

  playPlayerDamage() {
    // Pain sound: falling heavy grunt
    this.playSynth({
      frequencyStart: 180,
      frequencyEnd: 80,
      duration: 0.25,
      type: 'sawtooth',
      volume: 0.5,
    });
  }

  playBossSlam() {
    this.playSynth({
      frequencyStart: 120,
      frequencyEnd: 30,
      duration: 0.6,
      type: 'sawtooth',
      volume: 0.6,
    });
    this.playSynth({
      frequencyStart: 2000,
      frequencyEnd: 200,
      duration: 0.2,
      type: 'triangle',
      volume: 0.3,
    });
  }

  playBossScream() {
    this.playSynth({
      frequencyStart: 220,
      frequencyEnd: 110,
      duration: 0.8,
      type: 'sawtooth',
      volume: 0.5,
      detune: 50,
    });
  }

  playSwitch() {
    this.playSynth({
      frequencyStart: 600,
      frequencyEnd: 900,
      duration: 0.08,
      type: 'sine',
      volume: 0.3,
    });
  }

  playPressurePlate() {
    this.playSynth({
      frequencyStart: 300,
      frequencyEnd: 150,
      duration: 0.12,
      type: 'triangle',
      volume: 0.25,
    });
  }

  // Sequences background tracks
  startMusic(trackType: 'DUNGEON' | 'BOSS' | 'VICTORY' | 'GAMEOVER') {
    this.stopMusic();
    this.init();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.isMusicPlaying = true;
    this.musicGainNode = this.ctx.createGain();
    this.musicGainNode.gain.setValueAtTime(
      (this.settings.musicVolume / 100) * 0.15,
      this.ctx.currentTime
    );
    this.musicGainNode.connect(this.ctx.destination);

    // Setup tracks
    let tempo = 120;
    let melody: number[] = [];

    if (trackType === 'DUNGEON') {
      tempo = 90;
      // Dark atmospheric modal progression (A minor / D minor / Phrygian vibes)
      // notes in Hz: A3, C4, D4, E4, G4
      const A3 = 220.00;
      const C4 = 261.63;
      const D4 = 293.66;
      const Eb4 = 311.13;
      const E4 = 329.63;
      const G4 = 392.00;
      melody = [
        A3, 0, C4, A3, E4, 0, D4, C4,
        A3, 0, C4, A3, Eb4, 0, D4, Eb4,
        A3, 0, G4, E4, D4, 0, C4, A3,
        D4, 0, D4, D4, E4, Eb4, D4, C4
      ];
    } else if (trackType === 'BOSS') {
      tempo = 140;
      // Intense minor fast paced battle riff
      const A2 = 110.00;
      const C3 = 130.81;
      const D3 = 146.83;
      const Eb3 = 155.56;
      melody = [
        A2, A2, C3, A2, D3, A2, Eb3, D3,
        A2, A2, C3, A2, D3, D3, Eb3, Eb3,
        A2, A2, C3, A2, D3, A2, Eb3, D3,
        A2, C3, D3, Eb3, D3, C3, A2, 0
      ];
    } else if (trackType === 'VICTORY') {
      tempo = 110;
      // Uplifting major scale fanfare
      const C4 = 261.63;
      const E4 = 329.63;
      const G4 = 392.00;
      const C5 = 523.25;
      melody = [
        C4, E4, G4, C5, 0, C5, 0, C5,
        G4, 0, G4, 0, C5, 0, 0, 0
      ];
      this.playFanfare(melody, tempo, 'triangle');
      return;
    } else if (trackType === 'GAMEOVER') {
      tempo = 80;
      // Descending somber melody
      const G3 = 196.00;
      const Eb3 = 155.56;
      const D3 = 146.83;
      const C3 = 130.81;
      melody = [
        G3, 0, Eb3, 0, D3, 0, C3, 0,
        0, 0, 0, 0
      ];
      this.playFanfare(melody, tempo, 'sawtooth');
      return;
    }

    this.currentBpm = tempo;
    this.currentNotes = melody;
    this.currentNoteIndex = 0;

    const stepDuration = 60 / tempo / 2; // eighth notes

    const playStep = () => {
      if (!this.isMusicPlaying || !this.ctx || !this.musicGainNode) return;

      const now = this.ctx.currentTime;
      const freq = this.currentNotes[this.currentNoteIndex];

      if (freq > 0) {
        const osc = this.ctx.createOscillator();
        const stepGain = this.ctx.createGain();

        // Dungeon uses triangles (ambient), Boss uses square (heavy retro)
        osc.type = trackType === 'DUNGEON' ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);

        stepGain.gain.setValueAtTime(0.4, now);
        stepGain.gain.exponentialRampToValueAtTime(0.01, now + stepDuration * 0.9);

        osc.connect(stepGain);
        stepGain.connect(this.musicGainNode);

        osc.start(now);
        osc.stop(now + stepDuration * 0.9);

        // Add a simple bass echo line for Boss room
        if (trackType === 'BOSS' && this.currentNoteIndex % 2 === 0) {
          const bassOsc = this.ctx.createOscillator();
          const bassGain = this.ctx.createGain();
          bassOsc.type = 'triangle';
          bassOsc.frequency.setValueAtTime(freq * 0.5, now);
          bassGain.gain.setValueAtTime(0.6, now);
          bassGain.gain.exponentialRampToValueAtTime(0.01, now + stepDuration * 1.8);
          bassOsc.connect(bassGain);
          bassGain.connect(this.musicGainNode);
          bassOsc.start(now);
          bassOsc.stop(now + stepDuration * 1.8);
        }
      }

      this.currentNoteIndex = (this.currentNoteIndex + 1) % this.currentNotes.length;
      this.activeSequencer = window.setTimeout(playStep, stepDuration * 1000);
    };

    playStep();
  }

  // Non-looping fanfare player
  private playFanfare(notes: number[], bpm: number, type: OscillatorType) {
    if (!this.ctx || !this.musicGainNode) return;
    const now = this.ctx.currentTime;
    const stepDuration = 60 / bpm / 2;

    notes.forEach((freq, idx) => {
      if (freq > 0 && this.ctx && this.musicGainNode) {
        const osc = this.ctx.createOscillator();
        const stepGain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + idx * stepDuration);
        stepGain.gain.setValueAtTime(0.5, now + idx * stepDuration);
        stepGain.gain.exponentialRampToValueAtTime(0.01, now + idx * stepDuration + stepDuration * 0.95);
        osc.connect(stepGain);
        stepGain.connect(this.musicGainNode);
        osc.start(now + idx * stepDuration);
        osc.stop(now + idx * stepDuration + stepDuration);
      }
    });
  }

  stopMusic() {
    this.isMusicPlaying = false;
    if (this.activeSequencer !== null) {
      clearTimeout(this.activeSequencer);
      this.activeSequencer = null;
    }
    if (this.musicGainNode) {
      try {
        this.musicGainNode.disconnect();
      } catch (e) {}
      this.musicGainNode = null;
    }
  }
}

export const sounds = new SoundEngine();
