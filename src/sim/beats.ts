import type { Beat, SceneEvent } from "./types";

type Tone = Extract<Beat, { kind: "line" }>["tone"];

export const line = (text: string, tone?: Tone): Beat =>
  tone ? { kind: "line", text, tone } : { kind: "line", text };
export const why = (text: string): Beat => ({ kind: "why", text });
export const scene = (event: SceneEvent): Beat => ({ kind: "scene", event });
