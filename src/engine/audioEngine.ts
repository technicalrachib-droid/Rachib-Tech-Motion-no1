import { AmbientPreset, SfxPreset, VoiceConfig } from '../types/studio';
import { stripHighlightMarkers } from '../utils/sceneParser';

class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private voiceoverGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;

  private activeAmbientNodes: AudioNode[] = [];
  private pulseIntervalId: number | null = null;
  private currentPreset: AmbientPreset = 'off';
  private freqBuffer: Uint8Array<ArrayBuffer> | null = null;

  private voiceoverBuffer: AudioBuffer | null = null;
  private activeVoiceoverSource: AudioBufferSourceNode | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.92;

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.28;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.45;

      this.voiceoverGain = this.ctx.createGain();
      this.voiceoverGain.gain.value = 1.0;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.82;
      this.freqBuffer = new Uint8Array(
        new ArrayBuffer(this.analyser.frequencyBinCount)
      );

      this.streamDest = this.ctx.createMediaStreamDestination();

      this.ambientGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.voiceoverGain.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.masterGain.connect(this.streamDest);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getExportAudioStream(): MediaStream | null {
    this.ensureContext();
    return this.streamDest ? this.streamDest.stream : null;
  }

  public getFrequencyData(): Uint8Array | null {
    if (!this.analyser || !this.freqBuffer) return null;
    this.analyser.getByteFrequencyData(this.freqBuffer);
    return this.freqBuffer;
  }

  public hasVoiceoverBuffer(): boolean {
    return this.voiceoverBuffer !== null;
  }

  public async loadVoiceoverFromBlob(blob: Blob): Promise<number> {
    const ctx = this.ensureContext();
    const arrayBuf = await blob.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuf);
    this.voiceoverBuffer = decoded;
    return decoded.duration;
  }

  public clearVoiceoverBuffer(): void {
    this.stopVoiceoverBuffer();
    this.voiceoverBuffer = null;
  }

  public startVoiceoverBuffer(offsetSeconds = 0, volume = 1.0): void {
    if (!this.voiceoverBuffer) return;
    const ctx = this.ensureContext();
    this.stopVoiceoverBuffer();
    if (!this.voiceoverGain) return;

    this.voiceoverGain.gain.setValueAtTime(
      Math.max(0, Math.min(1.5, volume)),
      ctx.currentTime
    );

    const safeOffset = Math.max(0, offsetSeconds);
    if (safeOffset >= this.voiceoverBuffer.duration) return;

    const source = ctx.createBufferSource();
    source.buffer = this.voiceoverBuffer;
    source.connect(this.voiceoverGain);
    source.start(0, safeOffset);
    this.activeVoiceoverSource = source;
  }

  public stopVoiceoverBuffer(): void {
    if (this.activeVoiceoverSource) {
      try {
        this.activeVoiceoverSource.stop();
        this.activeVoiceoverSource.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.activeVoiceoverSource = null;
    }
  }

  public startAmbient(preset: AmbientPreset, volume: number): void {
    const ctx = this.ensureContext();
    if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(
        Math.max(0, Math.min(1, volume)),
        ctx.currentTime,
        0.08
      );
    }

    if (preset === 'off') {
      this.stopAmbient();
      return;
    }

    if (this.currentPreset === preset && this.activeAmbientNodes.length > 0) {
      return;
    }

    this.stopAmbient();
    this.currentPreset = preset;

    if (!this.ambientGain) return;

    if (preset === 'dark-tech') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 2.2;
      filter.connect(this.ambientGain);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      const freqs = [55, 82.41, 110, 164.81];
      const oscs = freqs.map((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.value = f;
        osc.detune.value = (idx - 1.5) * 4;
        const g = ctx.createGain();
        g.gain.value = idx === 0 ? 0.24 : 0.11;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        return osc;
      });

      this.activeAmbientNodes.push(filter, lfo, lfoGain, ...oscs);
    } else if (preset === 'motivational-pulse') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      filter.connect(this.ambientGain);

      const chordFreqs = [65.41, 130.81, 164.81, 196.0];
      chordFreqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.value = f;
        osc.detune.value = idx * 3;
        const g = ctx.createGain();
        g.gain.value = idx === 0 ? 0.24 : 0.12;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this.activeAmbientNodes.push(osc, g);
      });
      this.activeAmbientNodes.push(filter);

      this.pulseIntervalId = window.setInterval(() => {
        if (!this.ctx || !this.ambientGain || this.currentPreset !== 'motivational-pulse') return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(98, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.connect(g);
        g.connect(this.ambientGain);
        osc.start(now);
        osc.stop(now + 0.3);
      }, 545);
    } else if (preset === 'minimal-pad') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 280;
      filter.connect(this.ambientGain);

      const freqs = [73.42, 110.0, 146.83];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = idx === 0 ? 0.28 : 0.15;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this.activeAmbientNodes.push(osc, g);
      });
      this.activeAmbientNodes.push(filter);
    }
  }

  public updateAmbientVolume(volume: number): void {
    if (!this.ctx || !this.ambientGain) return;
    this.ambientGain.gain.setTargetAtTime(
      Math.max(0, Math.min(1, volume)),
      this.ctx.currentTime,
      0.06
    );
  }

  public stopAmbient(): void {
    if (this.pulseIntervalId !== null) {
      clearInterval(this.pulseIntervalId);
      this.pulseIntervalId = null;
    }
    this.activeAmbientNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    });
    this.activeAmbientNodes = [];
    this.currentPreset = 'off';
  }

  public playTransitionSfx(preset: SfxPreset, volume: number): void {
    if (preset === 'off' || volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;
    this.sfxGain.gain.setValueAtTime(Math.max(0, Math.min(1, volume)), ctx.currentTime);

    const now = ctx.currentTime;

    if (preset === 'whoosh') {
      const bufferSize = Math.floor(ctx.sampleRate * 0.35);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(220, now);
      filter.frequency.exponentialRampToValueAtTime(1600, now + 0.16);
      filter.frequency.exponentialRampToValueAtTime(300, now + 0.34);
      filter.Q.value = 1.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.55, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      noise.start(now);
      noise.stop(now + 0.35);
    } else if (preset === 'cyber-click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.075);
      gain.gain.setValueAtTime(0.38, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.085);
    } else if (preset === 'soft-chime') {
      const sfxOut = this.sfxGain;
      [523.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.04);
        gain.gain.setValueAtTime(0.001, now + idx * 0.04);
        gain.gain.linearRampToValueAtTime(0.22, now + idx * 0.04 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.45);
        osc.connect(gain);
        gain.connect(sfxOut);
        osc.start(now + idx * 0.04);
        osc.stop(now + idx * 0.04 + 0.46);
      });
    }
  }

  public speakText(text: string, voiceConfig: VoiceConfig): void {
    // If custom recorded/uploaded voiceover buffer is loaded, skip duplicate SpeechSynthesis
    if (this.voiceoverBuffer) return;
    if (!voiceConfig.enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    const clean = stripHighlightMarkers(text);
    if (!clean) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = voiceConfig.rate;
    utterance.pitch = voiceConfig.pitch;

    const voices = window.speechSynthesis.getVoices();
    if (voiceConfig.voiceURI) {
      const matched = voices.find((v) => v.voiceURI === voiceConfig.voiceURI);
      if (matched) utterance.voice = matched;
    } else {
      const hasBangla = /[\u0980-\u09FF]/.test(clean);
      const preferred = hasBangla
        ? voices.find((v) => v.lang.toLowerCase().startsWith('bn'))
        : voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (preferred) utterance.voice = preferred;
    }

    window.speechSynthesis.speak(utterance);
  }

  public stopSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}

export const audioEngine = new StudioAudioEngine();
