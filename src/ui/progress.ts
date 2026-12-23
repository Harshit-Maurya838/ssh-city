import { create } from "zustand";
import { levels } from "@/sim/levels";
import type { LevelId } from "@/sim/types";

const KEY = "ssh-city";

/** Finished levels. While a page hydrates, React sees the empty list. */
export const useProgress = create<{ done: LevelId[] }>()(() => ({ done: [] }));

/** Anything can be in the storage, so only real levels are taken from it. */
function read(): LevelId[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return levels.map(({ id }) => id).filter((id) => saved.includes(id));
  } catch {
    return [];
  }
}

export function finishLevel(level: LevelId) {
  // Reads again, because another tab may have finished a level too.
  const done = [
    ...new Set([...useProgress.getState().done, ...read(), level]),
  ];
  useProgress.setState({ done });
  try {
    localStorage.setItem(KEY, JSON.stringify(done));
  } catch {
    // Storage is blocked or full. The list still lasts until the page closes.
  }
}

if (typeof window !== "undefined") useProgress.setState({ done: read() });
