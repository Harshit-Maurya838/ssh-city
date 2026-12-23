"use client";

import Link from "next/link";
import { useRef } from "react";
import { levelNames } from "@/content/level-names";
import { levels } from "@/sim/levels";
import type { LevelId } from "@/sim/types";
import { useGame } from "./game-store";
import { useProgress } from "./progress";
import { Sheet } from "./sheet";
import { WordList } from "./word-list";

/** Lies over the city. Its parent is the size container. */
export function TopBar({ level }: { level: LevelId }) {
  const done = useProgress((state) => state.done);
  const sheet = useRef<HTMLDialogElement>(null);

  return (
    // Between the buttons, a drag still turns the city.
    <div className="pointer-events-none relative flex items-center gap-1.5 px-2.5 py-2.5 @max-[329px]:flex-wrap @max-[329px]:px-1 *:pointer-events-auto @min-[561px]:gap-2 @min-[561px]:px-4 @min-[561px]:py-3">
      <p className="mr-auto rounded-[11px] bg-cream p-1 font-display text-sm leading-[1.05] font-extrabold @max-[560px]:w-min @max-[429px]:hidden @min-[561px]:px-3 @min-[561px]:py-2 @min-[561px]:text-[17px]">
        SSH City
      </p>
      <nav aria-label="Levels" className="rounded-[14px] bg-cream p-1 @max-[429px]:mr-auto">
        <ul className="flex gap-1">
          {levels.map(({ id }) => (
            <li key={id}>
              <Link
                href={`/play/${id}`}
                aria-current={id === level ? "page" : undefined}
                // The open level has no new page to load, so start it again.
                onNavigate={() => {
                  if (id === level) void useGame.getState().open(level);
                }}
                className="relative flex min-h-11 min-w-11 items-center justify-center rounded-[11px] px-2.5 text-sm font-semibold whitespace-nowrap @max-[379px]:px-1.5 focus-visible:outline-ink aria-[current]:bg-ink aria-[current]:text-cream @min-[561px]:px-[13px] @min-[561px]:text-[15px]"
              >
                {levelNames[id]}
                {done.includes(id) && (
                  <>
                    <span className="sr-only"> (finished)</span>
                    {/* In the corner on phones, where a row has no space for it. */}
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 right-1.5 h-1.5 w-2.5 -rotate-45 border-b-[2.5px] border-l-[2.5px] @min-[561px]:static @min-[561px]:mb-1 @min-[561px]:ml-2"
                    />
                  </>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => sheet.current?.showModal()}
        className="min-h-11 cursor-pointer rounded-[14px] bg-cream px-[11px] text-sm font-semibold focus-visible:outline-ink @min-[561px]:px-3.5 @min-[561px]:text-[15px]"
      >
        Words
      </button>
      <Sheet
        ref={sheet}
        title="Words"
        actions={
          <button
            type="button"
            onClick={() => sheet.current?.close()}
            className="min-h-12 cursor-pointer rounded-[14px] bg-sun px-6 py-2.5 font-bold hover:bg-[#ffdc66] focus-visible:outline-ink"
          >
            Back to the game
          </button>
        }
      >
        {levels.map(({ id }) => (
          <section key={id} className="grid gap-4">
            <h3 className="font-display text-lg leading-[1.1] font-semibold">
              {levelNames[id]}
            </h3>
            <WordList level={id} />
          </section>
        ))}
      </Sheet>
    </div>
  );
}
