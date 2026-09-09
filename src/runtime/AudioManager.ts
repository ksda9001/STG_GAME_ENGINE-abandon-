import { AudioConfig, SfxEvent, SynthSoundConfig } from '../schema/types';

/**
 * 槽位制音频系统 (Slot-Based Audio Manager)
 * 支持原生 Web Audio 纯算法合成 (零依赖) 与自定义音频文件播放
 */
export class AudioManager {
  private config: AudioConfig;
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  // BGM 音频元素
  private bgmAudio: HTMLAudioElement | null = null;

  // 自定义音效 Audio 对象缓存
  private sfxAudioCache = new Map<string, HTMLAudioElement>();

  constructor(config: AudioConfig) {
    this.config = config;
  }

  private initCtx(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  updateConfig(config: AudioConfig): void {
    this.config = config;
    if (this.bgmAudio) {
      this.bgmAudio.volume = (config.bgm?.volume ?? 0.8) * config.masterVolume;
    }
  }

  setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.bgmAudio) {
      this.bgmAudio.muted = muted;
    }
  }

  setMasterVolume(volume: number): void {
    this.config.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.bgmAudio) {
      this.bgmAudio.volume = (this.config.bgm?.volume ?? 0.8) * this.config.masterVolume;
    }
  }

  /**
   * 触发指定音效事件
   */
  playEvent(event: SfxEvent): void {
    if (this.isMuted || !this.config.sfxEnabled) return;

    const slot = this.config.sfxSlots.find(s => s.event === event);
    if (!slot || slot.source === 'none') return;

    if (slot.source === 'custom_file' && slot.fileUrl) {
      this.playCustomFile(slot.fileUrl, slot.volume ?? 1.0);
    } else if (slot.source === 'procedural_synth' && slot.synth) {
      this.playSynthSound(slot.synth);
    }
  }

  private playCustomFile(url: string, slotVolume: number): void {
    try {
      let audio = this.sfxAudioCache.get(url);
      if (!audio) {
        audio = new Audio(url);
        this.sfxAudioCache.set(url, audio);
      }
      audio.volume = slotVolume * this.config.masterVolume;
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch {
      // 容错处理
    }
  }

  private playSynthSound(synth: SynthSoundConfig): void {
    this.initCtx();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = synth.oscillatorType;
    osc.frequency.setValueAtTime(synth.frequencyStart, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(10, synth.frequencyEnd),
      now + synth.duration
    );

    const masterVol = this.config.masterVolume;
    gain.gain.setValueAtTime(synth.gainStart * masterVol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + synth.duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + synth.duration);

    // 播放叠加层
    if (synth.layers && synth.layers.length > 0) {
      for (let i = 0; i < synth.layers.length; i++) {
        this.playSynthSound(synth.layers[i]);
      }
    }
  }

  /**
   * 播放 BGM
   */
  playBgm(): void {
    if (this.isMuted || !this.config.bgmEnabled || !this.config.bgm?.fileUrl) return;

    if (!this.bgmAudio || this.bgmAudio.src !== this.config.bgm.fileUrl) {
      this.bgmAudio = new Audio(this.config.bgm.fileUrl);
      this.bgmAudio.loop = this.config.bgm.loop ?? true;
    }
    this.bgmAudio.volume = (this.config.bgm.volume ?? 0.8) * this.config.masterVolume;
    this.bgmAudio.play().catch(() => {});
  }

  stopBgm(): void {
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio.currentTime = 0;
    }
  }

  dispose(): void {
    this.stopBgm();
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
    this.sfxAudioCache.clear();
  }
}
