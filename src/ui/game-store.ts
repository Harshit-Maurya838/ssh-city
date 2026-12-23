import { create } from "zustand";
import { act, play, start } from "@/sim/game";
import type {
  Action,
  Beat,
  Brief,
  GameState,
  LevelId,
  SceneEvent,
  Turn,
  World,
} from "@/sim/types";
import { finishLevel } from "./progress";

export type SceneDriver = {
  play(event: SceneEvent): Promise<void>;
  /** Drops running animations and jumps to the pose of this world. */
  reset(world: World): void;
};

/** `command` marks an echo typed at the shell prompt, not a yes/no answer. */
type Line = Extract<Beat, { kind: "line" }> & { command?: boolean };

type GameStore = {
  /** Null until a level is opened. Changes after the last beat of a turn. */
  game: GameState | null;
  lines: Line[];
  brief: Brief | null;
  /** True from the moment the player walks into the tower. */
  loggedIn: boolean;
  /** True while beats are playing. Input is refused then. */
  busy: boolean;
  /** Opens or restarts a level and drops the beats still waiting. */
  open(level: LevelId): Promise<void>;
  send(input: string): Promise<void>;
  /** For in-game buttons, such as "Ask the admin". */
  act(action: Action): Promise<void>;
};

let driver: SceneDriver | null = null;

/** Connects the 3D city. Without a driver, scene beats finish at once. */
export function setSceneDriver(next: SceneDriver | null) {
  driver = next;
  // The city can load after the first commands, so show what is true by now.
  const { game } = useGame.getState();
  if (game) driver?.reset(game.world);
}

let run = 0;

export const useGame = create<GameStore>()((set, get) => {
  async function playTurn({ state, beats }: Turn) {
    const id = run;
    for (const beat of beats) {
      switch (beat.kind) {
        case "line":
          set(({ lines, game }) => ({
            lines: [
              ...lines,
              beat.tone === "input" && game?.mode === "command"
                ? { ...beat, command: true }
                : beat,
            ],
          }));
          break;
        case "clear":
          set({ lines: [] });
          break;
        case "brief":
          set({ brief: beat.brief });
          break;
        case "why":
          set(({ brief }) => ({ brief: brief && { ...brief, why: beat.text } }));
          break;
        case "scene":
          if (beat.event.type === "enter-tower") set({ loggedIn: true });
          try {
            await driver?.play(beat.event);
          } catch (error) {
            // A broken animation must not lock the terminal.
            console.error(error);
          }
          if (id !== run) return;
      }
    }
    set({ game: state, busy: false });
    if (state.outcome === "won") finishLevel(state.level);
  }

  async function answer(take: (game: GameState) => Turn) {
    const { game, busy } = get();
    if (!game || busy) return;
    const turn = take(game);
    set({ busy: true });
    await playTurn(turn);
  }

  return {
    game: null,
    lines: [],
    brief: null,
    loggedIn: false,
    busy: false,
    open(level) {
      const turn = start(level);
      run++;
      set({
        game: turn.state,
        lines: [],
        brief: null,
        loggedIn: false,
        busy: true,
      });
      driver?.reset(turn.state.world);
      return playTurn(turn);
    },
    send: (input) => answer((game) => play(game, input)),
    act: (action) => answer((game) => act(game, action)),
  };
});
