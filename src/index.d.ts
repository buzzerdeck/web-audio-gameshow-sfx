export type SoundKind =
  | "select"
  | "reveal"
  | "buzz"
  | "correct"
  | "strike"
  | "lockout"
  | "tick";

export interface ToneStep {
  readonly type: OscillatorType;
  readonly startFreq: number;
  readonly endFreq: number;
  readonly offset: number;
  readonly duration: number;
  readonly peakGain: number;
}

export const SOUND_PRESETS: Readonly<Record<SoundKind, readonly ToneStep[]>>;
export const SOUND_KINDS: readonly SoundKind[];

export interface StudioAudioOptions {
  createContext?: () => AudioContext | null;
  volume?: number;
  muted?: boolean;
}

export interface StudioAudioEngine {
  play(kind: SoundKind): boolean;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  setVolume(volume: number): void;
  getVolume(): number;
  close(): Promise<void>;
}

export function createStudioAudio(options?: StudioAudioOptions): StudioAudioEngine;
export function playStudioSound(kind: SoundKind): boolean;
export function setStudioMuted(muted: boolean): void;
export function isStudioMuted(): boolean;
