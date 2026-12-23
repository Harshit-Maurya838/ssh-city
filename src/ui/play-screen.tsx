"use client";

import { useEffect } from "react";
import type { LevelId } from "@/sim/types";
import { useGame } from "./game-store";
import { TaskPanel } from "./task-panel";
import { Terminal } from "./terminal";

export function PlayScreen({ level, name }: { level: LevelId; name: string }) {
  useEffect(() => {
    void useGame.getState().open(level);
  }, [level]);

  return (
    <div className="grid h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,43fr)_minmax(0,57fr)] overflow-hidden max-[899px]:[@media(max-height:700px)]:grid-rows-[minmax(0,36fr)_minmax(0,64fr)] min-[900px]:grid-cols-[minmax(0,1fr)_clamp(380px,34vw,470px)] min-[900px]:grid-rows-[minmax(0,1fr)]">
      <main className="p-5">
        <h1 className="font-display text-2xl leading-[1.1] font-semibold">
          {name}
        </h1>
      </main>
      {/* On short screens the task gives way, so output and Run stay visible. */}
      <section
        aria-label="Task and terminal"
        className="grid grid-rows-[minmax(0,auto)_minmax(min-content,1fr)] overflow-hidden bg-ink"
      >
        <TaskPanel />
        <Terminal />
      </section>
    </div>
  );
}
