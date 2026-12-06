const VOLUME = 0.6;
/** Samples quieter than this are the silent head of the file, not the hit. */
const SILENCE_THRESHOLD = 0.01;
/** A bad outputLatency must not skip deep into the cue. */
const MAX_OUTPUT_LEAD_SEC = 0.15;

const CLIP_URL = {
  lock: "/sounds/block-falling.mp3",
  clear: "/sounds/block-break.mp3",
} as const;

type ClipName = keyof typeof CLIP_URL;

let context: AudioContext | null = null;
let output: GainNode | null = null;
const decoded = new Map<ClipName, AudioBuffer>();
const decoding = new Map<ClipName, Promise<void>>();

function audioCtor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  if (typeof window.AudioContext === "function") return window.AudioContext;
  const legacy = (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return typeof legacy === "function" ? legacy : null;
}

function ensureContext(): AudioContext | null {
  if (context) return context;
  const Ctor = audioCtor();
  if (!Ctor) return null;
  try {
    const created = new Ctor({ latencyHint: "interactive" });
    const gain = created.createGain();
    gain.gain.value = VOLUME;
    gain.connect(created.destination);
    context = created;
    output = gain;
    return created;
  } catch {
    return null;
  }
}

/** Index of the first sample louder than the silence threshold, or 0 if none. */
export function leadingSilentSamples(
  channels: readonly ArrayLike<number>[],
  threshold = SILENCE_THRESHOLD,
): number {
  const length = channels[0]?.length ?? 0;
  for (let i = 0; i < length; i += 1) {
    for (let c = 0; c < channels.length; c += 1) {
      const sample = channels[c]?.[i] ?? 0;
      if (sample > threshold || sample < -threshold) return i;
    }
  }
  return 0;
}

/** How far before "now" to schedule so output delay does not trail the lock. */
export function playbackStartTime(currentTime: number, outputLatency: number | undefined): number {
  if (typeof outputLatency !== "number" || !Number.isFinite(outputLatency) || outputLatency <= 0) {
    return 0;
  }
  if (!Number.isFinite(currentTime) || currentTime <= 0) return 0;
  const lead = Math.min(outputLatency, MAX_OUTPUT_LEAD_SEC);
  return Math.max(0, currentTime - lead);
}

function trimLeadingSilence(ctx: AudioContext, buffer: AudioBuffer): AudioBuffer {
  const channels: Float32Array[] = [];
  for (let c = 0; c < buffer.numberOfChannels; c += 1) {
    channels.push(buffer.getChannelData(c));
  }
  const start = leadingSilentSamples(channels);
  if (start <= 0 || start >= buffer.length) return buffer;

  const trimmed = ctx.createBuffer(buffer.numberOfChannels, buffer.length - start, buffer.sampleRate);
  for (let c = 0; c < channels.length; c += 1) {
    const data = channels[c];
    if (!data) continue;
    trimmed.copyToChannel(new Float32Array(data.subarray(start)), c);
  }
  return trimmed;
}

function decode(name: ClipName): void {
  if (decoded.has(name) || decoding.has(name)) return;
  const ctx = ensureContext();
  if (!ctx) return;

  const task = fetch(CLIP_URL[name])
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.arrayBuffer();
    })
    .then((bytes) => ctx.decodeAudioData(bytes.slice(0)))
    .then((buffer) => {
      decoded.set(name, trimLeadingSilence(ctx, buffer));
    })
    .catch(() => {
      // A missing clip must not stop the round.
    })
    .finally(() => {
      decoding.delete(name);
    });

  decoding.set(name, task);
}

export function preloadGameAudio(): void {
  decode("lock");
  decode("clear");
}

/** Call from the gesture that starts play so later cues are allowed. */
export function unlockGameAudio(): void {
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state !== "running") void ctx.resume();
  decode("lock");
  decode("clear");
}

function play(name: ClipName): void {
  const ctx = context;
  const gain = output;
  const buffer = decoded.get(name);
  if (!ctx || !gain || !buffer) return;
  if (ctx.state === "suspended") void ctx.resume();

  try {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    source.onended = () => {
      source.disconnect();
    };
    // Due by outputLatency, capped, so the trimmed attack meets the lock.
    // The piece is not held: this only moves the buffer's start time.
    source.start(playbackStartTime(ctx.currentTime, ctx.outputLatency));
  } catch {
    // A failed cue must not stop the round.
  }
}

export function playLockSound(): void {
  play("lock");
}

export function playClearSound(): void {
  play("clear");
}

if (typeof window !== "undefined") preloadGameAudio();
