import type { Action, Brief, Chip } from "@/sim/types";

/** Adds a word to the typed text. An "@" never gets a space on either side. */
export function addWord(value: string, { text, replace }: Chip) {
  const before = value.trimEnd();
  if (replace || !before) return text;
  const joined = text === "@" || before.endsWith("@");
  return before + (joined ? "" : " ") + text;
}

type Props = {
  brief: Brief;
  value: string;
  disabled: boolean;
  onFill(value: string): void;
  onAct(action: Action): void;
};

export function Chips({ brief, value, disabled, onFill, onAct }: Props) {
  const { chips, answer } = brief;
  if (!chips.length && !answer) return null;

  return (
    <div className="flex flex-wrap gap-1.5 px-4 py-1.5 min-[561px]:gap-2 min-[561px]:px-[18px] min-[561px]:py-2 min-[900px]:px-6 sideways:gap-1.5 sideways:px-4 sideways:py-1.5">
      {chips.map((chip) => (
        <button
          key={chip.text}
          type="button"
          disabled={disabled}
          onClick={() =>
            chip.action ? onAct(chip.action) : onFill(addWord(value, chip))
          }
          className={`${
            chip.action
              ? "bg-sun font-bold text-ink enabled:hover:bg-[#ffdc66]"
              : "bg-ink2 font-mono font-semibold text-white enabled:hover:bg-[#54305b]"
          } min-h-11 min-w-11 cursor-pointer rounded-[11px] px-3 text-sm disabled:cursor-default disabled:opacity-45 min-[561px]:px-3.5 min-[561px]:text-[15px] sideways:px-3 sideways:text-sm`}
        >
          {chip.text}
        </button>
      ))}
      {answer && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onFill(answer)}
          className="ml-auto min-h-11 cursor-pointer px-1.5 text-sm font-semibold underline underline-offset-4 disabled:cursor-default disabled:opacity-45 min-[561px]:text-[15px] sideways:text-sm"
        >
          Show answer
        </button>
      )}
    </div>
  );
}
