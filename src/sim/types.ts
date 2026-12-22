export type LevelId = 1 | 2 | 3;
export type InputMode = "command" | "yesno" | "password";
export type Fact = { label: string; value: string; hot?: boolean };
export type Chip = { text: string; replace?: boolean; action?: "ask-admin" };
export type Brief = {
  task: string;
  why: string;
  facts: Fact[];
  chips: Chip[];
  answer?: string;
};
export type World = {
  knownHost: "none" | "real" | "fake";
  impostor: boolean;
  bridgeUp: boolean;
  tunnelSealed: boolean;
  hasKeyPair: boolean;
  padlockOnTower: boolean;
};
export type SceneEvent =
  | { type: "bridge"; up: boolean }
  | { type: "tunnel"; sealed: boolean }
  | { type: "badge"; show: boolean; from: "real" | "fake" }
  | { type: "save-badge" }
  | { type: "forget-badge" }
  | { type: "say"; who: "guard" | "spy"; text: string | null }
  | { type: "enter-tower" }
  | { type: "reveal-impostor" }
  | { type: "restore-tower" }
  | { type: "make-keys" }
  | { type: "send-padlock" }
  | { type: "sign-note" };
export type Beat =
  | {
      kind: "line";
      text: string;
      tone?: "input" | "good" | "bad" | "warning" | "message";
    }
  | { kind: "brief"; brief: Brief }
  | { kind: "why"; text: string }
  | { kind: "scene"; event: SceneEvent }
  | { kind: "clear" };
export type GameState = {
  level: LevelId;
  step: string;
  mode: InputMode;
  world: World;
  outcome: "playing" | "won" | "lost";
};
export type Turn = { state: GameState; beats: Beat[] };
export type Level = {
  id: LevelId;
  start(): Turn;
  /** Gets trimmed input that no helper command has handled. */
  play(state: GameState, input: string): Turn;
};
