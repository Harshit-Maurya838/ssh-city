import { runBuiltin } from "./builtins";
import { levels } from "./levels";
import type { Action, Beat, GameState, LevelId, Turn } from "./types";

function findLevel(id: LevelId) {
  const level = levels.find((item) => item.id === id);
  if (!level) throw new Error(`Level ${id} is not registered`);
  return level;
}

/** Opens a level from the beginning. */
export function start(level: LevelId): Turn {
  return findLevel(level).start();
}

/** Answers one line of input. The old state is never changed. */
export function play(state: GameState, input: string): Turn {
  if (state.outcome !== "playing") return { state, beats: [] };

  const text = input.trim();
  // A password must never reach the screen, so it gets no echo.
  const echo: Beat[] =
    state.mode === "password" ? [] : [{ kind: "line", text, tone: "input" }];

  const helper = state.mode === "command" ? runBuiltin(text, state.world) : null;
  const turn = helper
    ? { state, beats: helper }
    : findLevel(state.level).play(state, text);
  return { state: turn.state, beats: [...echo, ...turn.beats] };
}

/** Answers an in-game button. Nothing was typed, so nothing is echoed. */
export function act(state: GameState, action: Action): Turn {
  const turn =
    state.outcome === "playing"
      ? findLevel(state.level).act?.(state, action)
      : undefined;
  return turn ?? { state, beats: [] };
}
