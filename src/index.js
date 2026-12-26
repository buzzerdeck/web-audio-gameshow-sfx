/**
 * 100% Web Audio API synthesized Broadcast Studio sound effects.
 * Zero external audio samples (.mp3/.wav), zero network requests, zero third-party melodies.
 *
 * Extracted and open-sourced under the MIT License from BuzzerDeck
 * (https://buzzerdeck.com/online-buzzer).
 */

export const SOUND_PRESETS = Object.freeze({
  select: Object.freeze([
    Object.freeze({ type: "triangle", startFreq: 520, endFreq: 680, offset: 0, duration: 0.14, peakGain: 0.11 }),
  ]),
  reveal: Object.freeze([
    Object.freeze({ type: "triangle", startFreq: 587.33, endFreq: 880, offset: 0, duration: 0.22, peakGain: 0.13 }),
  ]),
  buzz: Object.freeze([
    Object.freeze({ type: "sine", startFreq: 540, endFreq: 810, offset: 0, duration: 0.28, peakGain: 0.16 }),
    Object.freeze({ type: "triangle", startFreq: 1080, endFreq: 1080, offset: 0.04, duration: 0.18, peakGain: 0.06 }),
  ]),
  correct: Object.freeze([
    Object.freeze({ type: "triangle", startFreq: 523.25, endFreq: 523.25, offset: 0, duration: 0.11, peakGain: 0.13 }),
    Object.freeze({ type: "triangle", startFreq: 659.25, endFreq: 659.25, offset: 0.09, duration: 0.12, peakGain: 0.13 }),
    Object.freeze({ type: "triangle", startFreq: 783.99, endFreq: 783.99, offset: 0.18, duration: 0.24, peakGain: 0.14 }),
  ]),
  strike: Object.freeze([
    Object.freeze({ type: "sawtooth", startFreq: 155, endFreq: 118, offset: 0, duration: 0.32, peakGain: 0.14 }),
    Object.freeze({ type: "square", startFreq: 112, endFreq: 92, offset: 0.02, duration: 0.28, peakGain: 0.06 }),
  ]),
  lockout: Object.freeze([
    Object.freeze({ type: "square", startFreq: 210, endFreq: 150, offset: 0, duration: 0.14, peakGain: 0.08 }),
  ]),
  tick: Object.freeze([
    Object.freeze({ type: "sine", startFreq: 880, endFreq: 660, offset: 0, duration: 0.055, peakGain: 0.07 }),
  ]),
});

export const SOUND_KINDS = Object.freeze(Object.keys(SOUND_PRESETS));

function scheduleTone(ctx, tone, baseTime, volumeScale) {
  const startTime = baseTime + tone.offset;
  const duration = Math.max(0.02, tone.duration);
  const peakGain = Math.max(0.0002, Math.min(1, tone.peakGain * volumeScale));

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = tone.type;
  osc.frequency.setValueAtTime(Math.max(40, tone.startFreq), startTime);
  if (tone.endFreq !== tone.startFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, tone.endFreq), startTime + duration);
  }

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.012, duration * 0.4));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/**
 * Create an isolated studio audio engine instance.
 *
 * @param {object} [options]
 * @param {() => AudioContext | null} [options.createContext] - Optional custom AudioContext factory (useful for testing or shared contexts)
 * @param {number} [options.volume=1] - Master gain multiplier in (0, 2]
 * @param {boolean} [options.muted=false]
 */
export function createStudioAudio(options = {}) {
  let ctx = null;
  let muted = Boolean(options.muted);
  let volume = typeof options.volume === "number" && Number.isFinite(options.volume)
    ? Math.max(0, Math.min(2, options.volume))
    : 1;

  function resolveContext() {
    if (ctx) {
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        void ctx.resume();
      }
      return ctx;
    }
    if (typeof options.createContext === "function") {
      ctx = options.createContext();
    } else if (typeof window !== "undefined") {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) {
        ctx = new AudioCtor();
      }
    }
    if (ctx && ctx.state === "suspended" && typeof ctx.resume === "function") {
      void ctx.resume();
    }
    return ctx;
  }

  function play(kind) {
    if (muted || volume <= 0) return false;
    const preset = SOUND_PRESETS[kind];
    if (!preset) return false;
    const audioCtx = resolveContext();
    if (!audioCtx) return false;
    const now = audioCtx.currentTime;
    for (const tone of preset) {
      scheduleTone(audioCtx, tone, now, volume);
    }
    return true;
  }

  return {
    play,
    setMuted(next) {
      muted = Boolean(next);
    },
    isMuted() {
      return muted;
    },
    setVolume(next) {
      if (typeof next === "number" && Number.isFinite(next)) {
        volume = Math.max(0, Math.min(2, next));
      }
    },
    getVolume() {
      return volume;
    },
    async close() {
      if (ctx && typeof ctx.close === "function") {
        await ctx.close();
      }
      ctx = null;
    },
  };
}

const defaultStudio = createStudioAudio();

export function playStudioSound(kind) {
  return defaultStudio.play(kind);
}

export function setStudioMuted(muted) {
  defaultStudio.setMuted(muted);
}

export function isStudioMuted() {
  return defaultStudio.isMuted();
}
