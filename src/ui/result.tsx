"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { LevelId } from "@/sim/types";
import { useGame } from "./game-store";
import { Sheet } from "./sheet";
import { WordList } from "./word-list";

type Text = { title: string; text: string };

const WON: Record<LevelId, Text> = {
  1: {
    title: "You logged in",
    text: "You typed one line and four things happened: your laptop found the server, checked its badge, sealed the tunnel and proved who you are.",
  },
  2: {
    title: "You caught the copycat",
    text: "Most people meet that warning, get annoyed and make it disappear. You checked with a person first. Sometimes the cause is harmless, like a reinstalled server, but you only know once you ask.",
  },
  3: {
    title: "No more passwords",
    text: "Your private key never crossed the bridge. Only a signed note did, so there was no password for anyone to steal.",
  },
  4: {
    title: "You read the archive",
    text: "You knocked on your own laptop, and the tower fetched the page for you. SSH encrypted the part between your laptop and the tower. The last part, from the tower to the archive, was outside the SSH tunnel.",
  },
};

/** The commands to remember, shown after the last level. */
const COMMANDS = [
  ["ssh user@host", "Connect to a server."],
  ["ssh-keygen -t ed25519", "Make a key pair."],
  ["ssh-copy-id user@host", "Put your public key on a server."],
  ["ssh -L 8080:page-host:80 user@host", "Open a page that only the server can reach."],
];

const LOST: Partial<Record<LevelId, Text>> = {
  2: {
    title: "The copycat has your password",
    text: "You deleted the saved badge, accepted a new one without checking and typed your password. The tunnel was encrypted, but it led to the wrong tower.\n\nWhen you see that warning, ask someone you trust before you do anything else.",
  },
};

export function Result({
  level,
  lost = false,
}: {
  level: LevelId;
  lost?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    element?.querySelector<HTMLElement>("[data-main]")?.focus();
    // Undoes showModal, because React runs effects twice in development.
    return () => element?.close();
  }, []);

  const result = (lost ? LOST : WON)[level];
  if (!result) return null;
  const last = level === 4;
  const replay = () => void useGame.getState().open(level);

  return (
    <Sheet
      ref={dialog}
      title={result.title}
      aria-describedby="result-text"
      // The game is over, so there is nothing to go back to with Escape.
      closedby="none"
      onCancel={(event) => event.preventDefault()}
      className={lost ? "bg-red text-white" : undefined}
      actions={
        lost ? (
          <button
            type="button"
            data-main
            onClick={replay}
            className="min-h-12 cursor-pointer rounded-[14px] bg-sun px-6 py-2.5 font-bold text-ink hover:bg-[#ffdc66] focus-visible:outline-white"
          >
            Try again
          </button>
        ) : (
          <>
            <Link
              data-main
              href={`/play/${last ? 1 : level + 1}`}
              className="inline-flex min-h-12 items-center rounded-[14px] bg-sun px-6 py-2.5 font-bold hover:bg-[#ffdc66] focus-visible:outline-ink"
            >
              {last ? "Play from level 1" : `Play level ${level + 1}`}
            </Link>
            {!last && (
              <button
                type="button"
                onClick={replay}
                className="min-h-12 cursor-pointer rounded-[14px] px-[18px] py-2.5 font-bold shadow-[inset_0_0_0_2px_currentColor] focus-visible:outline-ink"
              >
                Replay
              </button>
            )}
          </>
        )
      }
    >
      <p id="result-text" className="whitespace-pre-line">
        {result.text}
      </p>
      {last && (
        <>
          <dl className="grid gap-2">
            {COMMANDS.map(([command, meaning]) => (
              <div
                key={command}
                className="rounded-xl bg-ink px-3.5 py-2.5 text-cream"
              >
                <dt className="font-mono font-semibold wrap-anywhere text-sun">
                  {command}
                </dt>
                <dd>{meaning}</dd>
              </div>
            ))}
          </dl>
          <p>
            These four work in a real terminal too. Planned next levels: jump
            hosts and stopping bots.
          </p>
        </>
      )}
      {!lost && <WordList level={level} />}
    </Sheet>
  );
}
