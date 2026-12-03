import { apiFetch } from "./client";

/** Mirrors API `GET /v1/voice/cue/today`. `audioBase64` is absent for text-only cues. */
export type VoiceCue = {
  readonly text: string;
  readonly audioBase64?: string;
  readonly contentType: string;
  readonly cached: boolean;
  readonly remaining: number;
};

/** AMI-224: `audio` (a tap) asks for cloud TTS, Pro only. Default is text only (device TTS, $0). */
export const getTodayVoiceCue = (date?: string, opts: { readonly audio?: boolean } = {}) =>
  apiFetch<VoiceCue>("/v1/voice/cue/today", { query: { date, audio: opts.audio ? 1 : undefined }, quiet: true });
