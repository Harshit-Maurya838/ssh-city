"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
  type SubmitEvent,
} from "react";
import { LAPTOP_USER, USER } from "@/sim/facts";
import { Chips } from "./chips";
import { useGame } from "./game-store";

const LAPTOP_PROMPT = `${LAPTOP_USER}@laptop:~$`;
const TOWER_PROMPT = `${USER}@tower:~$`;
const PROMPTS = {
  command: LAPTOP_PROMPT,
  yesno: "yes or no:",
  password: "password:",
};

const TONES = {
  input: "font-bold text-white",
  good: "text-sun",
  bad: "text-[#ffa49a]",
  warning: "my-1 bg-red px-2 py-[3px] font-bold text-white",
  message:
    "my-1.5 rounded-[10px] bg-ink2 px-3 py-2 font-sans text-[15px] text-white",
};

const isTouch = () => matchMedia("(pointer: coarse)").matches;
const noSubscription = () => () => {};

export function Terminal() {
  const { game, lines, brief, busy, loggedIn } = useGame();
  const mode = game?.mode ?? "command";
  const ready = !busy && game?.outcome === "playing";
  const touch = useSyncExternalStore(noSubscription, isTouch, () => false);

  const [value, setValue] = useState("");
  // Commands only. Answers and passwords never go in here.
  const past = useRef<string[]>([]);
  const position = useRef(0);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const focusInput = () => {
    if (!isTouch()) input.current?.focus();
  };

  // Also after "Replay", which starts the level again on the same page.
  useEffect(() => {
    if (game?.outcome === "playing") focusInput();
  }, [game?.outcome]);

  useEffect(() => {
    // Next.js keeps a page's state after leaving it. Without this, a password
    // typed halfway would be visible when the level opens again.
    return () => setValue("");
  }, []);

  useEffect(() => {
    log.current?.scrollTo(0, log.current.scrollHeight);
  }, [lines]);

  useEffect(() => {
    const area = log.current;
    if (!area) return;
    const observer = new ResizeObserver(() =>
      area.scrollTo(0, area.scrollHeight),
    );
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!ready) return;
    const text = value.trim();
    if (mode === "command" && text) {
      past.current.push(text);
      position.current = past.current.length;
    }
    setValue("");
    focusInput();
    void useGame.getState().send(text);
  }

  function walkHistory(event: KeyboardEvent) {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step || !ready || mode !== "command" || !past.current.length) return;
    event.preventDefault();
    position.current = Math.max(
      0,
      Math.min(past.current.length, position.current + step),
    );
    setValue(past.current[position.current] ?? "");
  }

  function focusFromClick(event: MouseEvent) {
    const onButton = (event.target as Element).closest("button");
    if (!onButton && !getSelection()?.toString()) focusInput();
  }

  return (
    <div
      onClick={focusFromClick}
      className="grid grid-rows-[minmax(65px,1fr)_auto_auto] sideways:grid-rows-[minmax(76px,1fr)_auto_auto] bg-ink text-[#ffe9d2]"
    >
      <div
        ref={log}
        role="log"
        aria-label="Terminal output"
        tabIndex={0}
        className="overflow-y-auto overscroll-contain contain-size px-4 pt-2.5 pb-1 font-mono text-[13px] leading-[1.55] wrap-anywhere whitespace-pre-wrap min-[561px]:px-[18px] min-[561px]:pt-3.5 min-[561px]:pb-1.5 min-[561px]:text-sm min-[561px]:leading-[1.55] min-[900px]:px-6 min-[900px]:pt-[18px] sideways:px-4 sideways:pt-2.5 sideways:pb-1 sideways:text-[13px] sideways:leading-[1.55]"
      >
        {lines.map((line, index) => (
          <div key={index} className={line.tone && TONES[line.tone]}>
            {line.command && (
              <span className="font-normal text-[#8fd6d0]">
                {LAPTOP_PROMPT}{" "}
              </span>
            )}
            {line.text}
          </div>
        ))}
      </div>

      {brief && (
        <Chips
          brief={brief}
          value={value}
          disabled={!ready}
          onFill={(text) => {
            setValue(text);
            focusInput();
          }}
          onAct={(action) => {
            setValue("");
            focusInput();
            void useGame.getState().act(action);
          }}
        />
      )}

      <form
        onSubmit={submit}
        className="mt-1 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 border-t border-ink2 px-4 pt-1 pb-2.5 focus-within:shadow-[inset_0_3px_0_-1px_var(--color-sun)] min-[561px]:px-[18px] min-[561px]:pt-2 min-[561px]:pb-4 min-[900px]:px-6 min-[900px]:pt-2.5 min-[900px]:pb-5 sideways:mt-0 sideways:px-4 sideways:pt-1 sideways:pb-2"
      >
        <label
          htmlFor="command-line"
          className="font-mono text-[13px] whitespace-nowrap text-[#8fd6d0] min-[561px]:text-sm"
        >
          {loggedIn ? TOWER_PROMPT : PROMPTS[mode]}
        </label>
        {/* Not type="password": that makes browsers offer to save it. No name,
            so a form sent before the page is ready carries no text. */}
        <input
          ref={input}
          id="command-line"
          value={value}
          onChange={(event) => {
            if (ready) setValue(event.target.value);
          }}
          onKeyDown={walkHistory}
          placeholder={
            mode !== "command" || loggedIn
              ? ""
              : touch
                ? "Tap the words"
                : "Type a command"
          }
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          className={`w-full bg-transparent py-3 font-mono text-base caret-sun outline-none placeholder:text-[#b294b3] ${
            mode === "password"
              ? "text-transparent selection:bg-transparent selection:text-transparent"
              : "text-white"
          }`}
        />
        <button
          disabled={!ready}
          className="min-h-11 cursor-pointer rounded-[11px] bg-sun px-[18px] font-bold text-ink disabled:cursor-default disabled:opacity-45"
        >
          Run
        </button>
      </form>
    </div>
  );
}
