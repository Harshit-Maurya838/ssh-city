"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { words } from "@/content/words";
import type { LevelId } from "@/sim/types";
import { useGame } from "./game-store";

const RESULTS: Partial<Record<LevelId, { title: string; text: string }>> = {
  1: {
    title: "You logged in",
    text: "You typed one line and four things happened: your laptop found the server, checked its badge, sealed the tunnel and proved who you are.",
  },
  2: {
    title: "You caught the copycat",
    text: "Most people meet that warning, get annoyed and make it disappear. You checked with a person first. Sometimes the cause is harmless, like a reinstalled server, but you only know once you ask.",
  },
};

export function Result({ level }: { level: LevelId }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const next = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    next.current?.focus();
    // Next.js keeps this page hidden after leaving it. An open dialog would
    // still block the page that is on screen.
    return () => element?.close();
  }, []);

  const result = RESULTS[level];
  if (!result) return null;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="result-title"
      aria-describedby="result-text"
      // The game is over, so there is nothing to go back to with Escape.
      closedby="none"
      onCancel={(event) => event.preventDefault()}
      className="m-auto max-h-[calc(100dvh-32px)] w-[min(620px,calc(100vw-32px))] max-w-none flex-col overflow-hidden rounded-[22px] bg-cream text-ink backdrop:bg-[rgb(43_18_48/.62)] open:flex"
    >
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="result-title"
        className="grid min-h-0 gap-4 overflow-y-auto px-[clamp(22px,4vw,36px)] pt-[clamp(22px,4vw,36px)] pb-4 -outline-offset-4 focus-visible:outline-ink"
      >
        <h2
          id="result-title"
          className="font-display text-[clamp(25px,5vw,34px)] leading-[1.1] font-extrabold text-balance"
        >
          {result.title}
        </h2>
        <p id="result-text">{result.text}</p>
        <dl className="grid gap-3">
          {words
            .filter((word) => word.level === level)
            .map(({ slug, term, meaning }) => (
              <div key={slug}>
                <dt className="text-[17px] font-bold">{term}</dt>
                <dd className="leading-[1.45]">{meaning}</dd>
              </div>
            ))}
        </dl>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2.5 px-[clamp(22px,4vw,36px)] pt-3 pb-[clamp(18px,3vw,28px)]">
        <Link
          ref={next}
          href={`/play/${level + 1}`}
          className="inline-flex min-h-12 items-center rounded-[14px] bg-sun px-6 py-2.5 font-bold hover:bg-[#ffdc66] focus-visible:outline-ink"
        >
          Play level {level + 1}
        </Link>
        <button
          type="button"
          onClick={() => void useGame.getState().open(level)}
          className="min-h-12 cursor-pointer rounded-[14px] px-[18px] py-2.5 font-bold shadow-[inset_0_0_0_2px_currentColor] focus-visible:outline-ink"
        >
          Replay
        </button>
      </div>
    </dialog>
  );
}
