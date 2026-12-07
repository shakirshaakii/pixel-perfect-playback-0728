/** Browser-only mixer. All audio bytes go through the existing file repository. */
import { repos } from "@/lib/repos";
import type { ExperienceConfig } from "@/lib/experience-model";
import { audioEnvelope } from "@/lib/experience/model";
import { licensedTracks } from "@/lib/experience/tracks.config";
import {
  clipGain,
  clipLength,
  scheduleFor,
  type AudioTimeline,
} from "@/lib/experience/audio";

type Channel = { source: AudioBufferSourceNode; gain: GainNode };
export class ExperienceMixer {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private channels: Channel[] = [];
  private generation = 0;
  private startedAt = 0;
  private offset = 0;
  private config: ExperienceConfig["sound"] | null = null;
  async unlock() {
    this.ctx ??= new AudioContext();
    await this.ctx.resume();
  }
  private async buffer(url: string) {
    const cached = this.buffers.get(url);
    if (cached) return cached;
    const ctx = this.ctx;
    if (!ctx) return null;
    const bytes = await repos.files.read(url, new AbortController().signal);
    const buffer = await ctx.decodeAudioData(await bytes.arrayBuffer());
    this.buffers.set(url, buffer);
    return buffer;
  }
  async start(config: ExperienceConfig["sound"], time: number, total: number) {
    this.stop();
    this.config = config;
    const generation = this.generation;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    this.startedAt = ctx.currentTime;
    this.offset = time;
    const musicUrl =
      config.customUrl || licensedTracks.find((t) => t.id === config.trackId)?.filePath || "";
    const entries = [
      ...(config.mode !== "none" && config.mode !== "voice" && musicUrl
        ? [{ url: musicUrl, voice: false }]
        : []),
      ...((config.mode === "voice" || config.mode === "both") && config.voiceUrl
        ? [{ url: config.voiceUrl, voice: true }]
        : []),
    ];
    await Promise.all(
      entries.map(async (entry) => {
        try {
          const buffer = await this.buffer(entry.url);
          if (!buffer || generation !== this.generation) return;
          const elapsed = time + (ctx.currentTime - this.startedAt);
          const offset = entry.voice ? config.trimStart + elapsed : config.startAt + elapsed;
          const end = entry.voice
            ? Math.min(buffer.duration, config.trimEnd || config.voiceSeconds || buffer.duration)
            : buffer.duration;
          if (offset >= end || elapsed >= total) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          source.connect(gain).connect(ctx.destination);
          const volume = (entry.voice ? config.voiceVolume : config.volume) / 100;
          gain.gain.setValueAtTime(
            volume * audioEnvelope(elapsed, total, config.fadeIn, config.fadeOut),
            ctx.currentTime,
          );
          if (config.fadeIn && elapsed < 2)
            gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 2 - elapsed);
          if (config.fadeOut) {
            const fadeAt = Math.max(ctx.currentTime, total - elapsed + ctx.currentTime - 2);
            gain.gain.setValueAtTime(volume, fadeAt);
            gain.gain.linearRampToValueAtTime(
              0,
              Math.max(fadeAt, total - elapsed + ctx.currentTime),
            );
          }
          source.start(0, Math.max(0, offset), Math.min(end - offset, total - elapsed));
          this.channels.push({ source, gain });
        } catch {
          /* Audio failure never interrupts the photographs. */
        }
      }),
    );
  }
  sync(time: number, total: number) {
    const ctx = this.ctx;
    const config = this.config;
    if (ctx && config && Math.abs(this.offset + ctx.currentTime - this.startedAt - time) > 0.4)
      void this.start(config, time, total);
  }
  stop() {
    this.generation++;
    for (const c of this.channels) {
      try {
        c.source.stop();
      } catch {}
      c.source.disconnect();
      c.gain.disconnect();
    }
    this.channels = [];
    this.config = null;
  }
  dispose() {
    this.stop();
    void this.ctx?.close();
    this.ctx = null;
  }
}
export async function inspectAudio(url: string, count = 48): Promise<{ seconds: number; peaks: number[] }> {
  const ctx = new AudioContext();
  try {
    const blob = await repos.files.read(url, new AbortController().signal);
    const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
    const data = buffer.getChannelData(0);
    const size = Math.max(1, Math.floor(data.length / count));
    return {
      seconds: buffer.duration,
      peaks: Array.from({ length: count }, (_, i) => {
        let max = 0;
        for (let j = i * size; j < Math.min((i + 1) * size, data.length); j += 64)
          max = Math.max(max, Math.abs(data[j] ?? 0));
        return max;
      }),
    };
  } finally {
    await ctx.close();
  }
}

/**
 * Timeline mixer: schedules every clip by timeline time with Web Audio, applies clip and lane
 * volume plus fades, and restarts sources at the right offset whenever the playhead jumps.
 */
export class ClipMixer {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, Promise<AudioBuffer | null>>();
  private nodes: { source: AudioBufferSourceNode; gain: GainNode }[] = [];
  private generation = 0;
  private startedAt = 0;
  private offset = 0;
  private audio: AudioTimeline | null = null;
  private total = 0;
  private failed = new Set<string>();
  constructor(private onFail?: (name: string) => void) {}
  async unlock() {
    this.ctx ??= new AudioContext();
    await this.ctx.resume();
  }
  get unlocked() {
    return this.ctx?.state === "running";
  }
  private buffer(src: string): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(src);
    if (cached) return cached;
    const ctx = this.ctx;
    if (!ctx) return Promise.resolve(null);
    const load = (async () => {
      const bytes = await repos.files.read(src, new AbortController().signal);
      return ctx.decodeAudioData(await bytes.arrayBuffer());
    })().catch(() => null);
    this.buffers.set(src, load);
    return load;
  }
  start(audio: AudioTimeline, time: number, total: number) {
    this.stop();
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    this.audio = audio;
    this.total = total;
    this.startedAt = ctx.currentTime;
    this.offset = time;
    const generation = this.generation;
    for (const clip of audio.clips) {
      const gainValue = clipGain(audio, clip);
      if (gainValue <= 0 || clip.timelineStart >= total) continue;
      void this.buffer(clip.src).then((buffer) => {
        if (generation !== this.generation) return;
        if (!buffer) {
          if (!this.failed.has(clip.src)) {
            this.failed.add(clip.src);
            this.onFail?.(clip.name);
          }
          return;
        }
        // Time has moved on while decoding; schedule from "now" on the timeline.
        const now = this.offset + (ctx.currentTime - this.startedAt);
        const plan = scheduleFor(clip, now);
        if (!plan) return;
        const length = Math.min(plan.length, buffer.duration - plan.offset, total - now - plan.delay);
        if (length <= 0.01) return;
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        source.connect(gain).connect(ctx.destination);
        const at = ctx.currentTime + plan.delay;
        const local = plan.offset - clip.inPoint;
        const len = clipLength(clip);
        const end = at + length;
        const g = gain.gain;
        const startGain =
          gainValue *
          Math.min(1, clip.fadeIn > 0 ? local / clip.fadeIn : 1, clip.fadeOut > 0 ? (len - local) / clip.fadeOut : 1);
        g.setValueAtTime(Math.max(0, startGain), ctx.currentTime);
        if (clip.fadeIn > 0 && local < clip.fadeIn)
          g.linearRampToValueAtTime(gainValue, at + (clip.fadeIn - local));
        if (clip.fadeOut > 0) {
          const fadeAt = at + Math.max(0, len - clip.fadeOut - local);
          if (fadeAt < end) {
            g.setValueAtTime(local > len - clip.fadeOut ? startGain : gainValue, fadeAt);
            g.linearRampToValueAtTime(0, at + (len - local));
          }
        }
        source.start(at, plan.offset, length);
        this.nodes.push({ source, gain });
      });
    }
  }
  /** Restart when the playhead jumps (seek/scrub) more than a little from the audio clock. */
  sync(time: number) {
    const ctx = this.ctx;
    const audio = this.audio;
    if (!ctx || !audio) return;
    if (Math.abs(this.offset + ctx.currentTime - this.startedAt - time) > 0.35)
      this.start(audio, time, this.total);
  }
  stop() {
    this.generation += 1;
    for (const n of this.nodes) {
      try {
        n.source.stop();
      } catch {
        /* already stopped */
      }
      n.source.disconnect();
      n.gain.disconnect();
    }
    this.nodes = [];
    this.audio = null;
  }
  dispose() {
    this.stop();
    void this.ctx?.close();
    this.ctx = null;
  }
}
