/** Studio sound: a gentle synthesised pad per track (stand-in until licensed audio files are added), uploaded music and voice notes. Browser only. */
import { findTrack, type Track } from "@/lib/studio-presets";
import type { ExperienceConfig } from "@/lib/experience-model";

const progression = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]];

export class StudioSound {
  private ctx: AudioContext | null = null;
  private music: GainNode | null = null;
  private timer = 0;
  private media: HTMLAudioElement | null = null;
  private voice: HTMLAudioElement | null = null;
  private voiceStop = 0;

  private ensure(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.music = this.ctx.createGain();
      this.music.connect(this.ctx.destination);
    }
    void this.ctx.resume();
    return this.ctx;
  }

  start(config: ExperienceConfig["sound"]) {
    this.stop();
    if (config.mode === "none") return;
    const ctx = this.ensure();
    const gain = this.music!;
    const target = (config.volume / 100) * (config.mode === "both" && config.voiceUrl ? 0.45 : 1);
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setValueAtTime(config.fadeIn ? 0 : target, ctx.currentTime);
    if (config.fadeIn) gain.gain.linearRampToValueAtTime(target, ctx.currentTime + 2);
    if (config.mode !== "voice") {
      if (config.customUrl) {
        this.media = new Audio(config.customUrl);
        this.media.loop = config.loop;
        this.media.volume = target;
        this.media.currentTime = config.startAt;
        void this.media.play().catch(() => undefined);
      } else {
        const track = findTrack(config.trackId);
        if (track) this.pad(ctx, gain, track);
      }
    }
    if ((config.mode === "voice" || config.mode === "both") && config.voiceUrl) {
      this.voice = new Audio(config.voiceUrl);
      this.voice.volume = config.voiceVolume / 100;
      this.voice.currentTime = config.trimStart;
      void this.voice.play().catch(() => undefined);
      const end = config.trimEnd || config.voiceSeconds;
      this.voiceStop = window.setTimeout(() => this.voice?.pause(), Math.max(0, end - config.trimStart) * 1000);
    }
  }

  private pad(ctx: AudioContext, out: GainNode, track: Track) {
    const chordSeconds = (60 / track.bpm) * 4;
    let next = ctx.currentTime + 0.05;
    let step = 0;
    const schedule = () => {
      while (next < ctx.currentTime + 1.2) {
        const chord = progression[step % progression.length] ?? [0, 4, 7];
        chord.forEach((interval) => {
          const freq = 220 * Math.pow(2, (track.root + interval - 12) / 12);
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          const filter = ctx.createBiquadFilter();
          osc.type = track.category === "Celebration" ? "sawtooth" : "triangle";
          osc.frequency.value = freq;
          filter.type = "lowpass";
          filter.frequency.value = track.category === "Celebration" ? 1800 : 900;
          env.gain.setValueAtTime(0, next);
          env.gain.linearRampToValueAtTime(0.07, next + chordSeconds * 0.3);
          env.gain.linearRampToValueAtTime(0, next + chordSeconds * 1.05);
          osc.connect(filter).connect(env).connect(out);
          osc.start(next);
          osc.stop(next + chordSeconds * 1.1);
        });
        next += chordSeconds;
        step += 1;
      }
    };
    schedule();
    this.timer = window.setInterval(schedule, 300);
  }

  setVolume(volume: number) {
    if (this.music && this.ctx) this.music.gain.setTargetAtTime(volume / 100, this.ctx.currentTime, 0.1);
    if (this.media) this.media.volume = volume / 100;
  }

  stop() {
    window.clearInterval(this.timer);
    window.clearTimeout(this.voiceStop);
    if (this.music && this.ctx) {
      this.music.disconnect();
      this.music = this.ctx.createGain();
      this.music.connect(this.ctx.destination);
    }
    this.media?.pause();
    this.media = null;
    this.voice?.pause();
    this.voice = null;
  }

  /** Short sample of a track for the library list. */
  sample(trackId: string) {
    this.stop();
    const ctx = this.ensure();
    const track = findTrack(trackId);
    if (!track || !this.music) return;
    this.music.gain.setValueAtTime(0.7, ctx.currentTime);
    this.pad(ctx, this.music, track);
    this.voiceStop = window.setTimeout(() => this.stop(), 6000);
  }
}

/** 48 loudness bars for a waveform. */
export async function waveformPeaks(url: string): Promise<{ peaks: number[]; seconds: number }> {
  const ctx = new AudioContext();
  const buffer = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer());
  const data = buffer.getChannelData(0);
  const size = Math.floor(data.length / 48) || 1;
  const peaks = Array.from({ length: 48 }, (_, i) => {
    let max = 0;
    for (let j = i * size; j < (i + 1) * size && j < data.length; j += 64) max = Math.max(max, Math.abs(data[j] ?? 0));
    return Math.round(max * 100) / 100;
  });
  void ctx.close();
  return { peaks, seconds: buffer.duration };
}
