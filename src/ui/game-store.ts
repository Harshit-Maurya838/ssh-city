import { create } from "zustand";
import { play, start } from "@/sim/game";
import type { Beat, Brief, GameState, LevelId, SceneEvent, Turn } from "@/sim/types";

type SceneDriver = (event: SceneEvent) => Promise<void>;

type GameStore = {
  /** Null until a level is opened. Changes after the last beat of a turn. */
  game: GameState | null;
  lines: Extract<Beat, { kind: "line" }>[];
  brief: Brief | null;
  /** True while beats are playing. Input is refused then. */
  busy: boolean;
  /** Opens or restarts a level and drops the beats still waiting. */
  open(level: LevelId): Promise<void>;
  send(input: string): Promise<void>;
};

let playScene: SceneDriver | null = null;

/** Connects the 3D city. Without a driver, scene beats finish at once. */
export function setSceneDriver(driver: SceneDriver | null) {
  playScene = driver;
}

let run = 0;

export const useGame = create<GameStore>()((set, get) => {
  async function playTurn({ state, beats }: Turn) {
    const id = run;
    for (const beat of beats) {
      switch (beat.kind) {
        case "line":
          set(({ lines }) => ({ lines: [...lines, beat] }));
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
          try {
            await playScene?.(beat.event);
          } catch (error) {
            // A broken animation must not lock the terminal.
            console.error(error);
          }
          if (id !== run) return;
      }
    }
    set({ game: state, busy: false });
  }

  return {
    game: null,
    lines: [],
    brief: null,
    busy: false,
    open(level) {
      const turn = start(level);
      run++;
      set({ game: turn.state, lines: [], brief: null, busy: true });
      return playTurn(turn);
    },
    async send(input) {
      const { game, busy } = get();
      if (!game || busy) return;
      const turn = play(game, input);
      set({ busy: true });
      await playTurn(turn);
    },
  };
});
