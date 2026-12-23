export type LevelId = 1 | 2 | 3 | 4;
export type InputMode = "command" | "yesno" | "password";
export type Fact = { label: string; value: string; hot?: boolean };
/** What an in-game button does. It is not a typed command. */
export type Action = "ask-admin";
export type Chip = { text: string; replace?: boolean; action?: Action };
export type Brief = {
  task: string;
  why: string;
  facts: Fact[];
  chips: Chip[];
  answer?: string;
};
export type Forward = { host: string; port: number };
export type World = {
  knownHost: "none" | "real" | "fake";
  impostor: boolean;
  bridgeUp: boolean;
  tunnelSealed: boolean;
  hasKeyPair: boolean;
  padlockOnTower: boolean;
  /** Where door 8080 on the laptop leads, as seen from the tower. */
  forward: Forward | null;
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
  | { type: "sign-note" }
  | { type: "forward"; open: boolean }
  /** Goes in at door 8080. `page` says if it brings a page back. */
  | { type: "parcel"; to: "archive" | "tower"; page: boolean }
  /** Gives time to read before a result covers the terminal. */
  | { type: "pause" };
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
  /** Only for levels with in-game buttons. */
  act?(state: GameState, action: Action): Turn;
};
