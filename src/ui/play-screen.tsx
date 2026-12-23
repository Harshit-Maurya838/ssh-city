"use client";

import { useEffect } from "react";
import { CityView } from "@/scene/city-view";
import type { LevelId } from "@/sim/types";
import { setSceneDriver, useGame } from "./game-store";
import { Result } from "./result";
import { TaskPanel } from "./task-panel";
import { Terminal } from "./terminal";

export function PlayScreen({ level, name }: { level: LevelId; name: string }) {
  const outcome = useGame((state) => state.game?.outcome);

  useEffect(() => {
    void useGame.getState().open(level);
  }, [level]);

  return (
    <div className="grid h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,43fr)_minmax(0,57fr)] overflow-hidden max-[899px]:[@media(max-height:700px)]:grid-rows-[minmax(0,33fr)_minmax(0,67fr)] min-[900px]:grid-cols-[minmax(0,1fr)_clamp(380px,34vw,470px)] min-[900px]:grid-rows-[minmax(0,1fr)] sideways:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] sideways:grid-rows-[minmax(0,1fr)]!">
      <main className="relative overflow-hidden p-5">
        <CityView level={level} connect={setSceneDriver} />
        <h1 className="relative font-display text-2xl leading-[1.1] font-semibold">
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
      {outcome === "won" && <Result level={level} />}
      {outcome === "lost" && <Result level={level} lost />}
    </div>
  );
}
