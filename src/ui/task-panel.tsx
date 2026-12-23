"use client";

import { Fragment, useId } from "react";
import { useGame } from "./game-store";

/** Shows `code` and **bold** words. Everything else stays plain text. */
export function RichText({ text }: { text: string }) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, index) => {
    // The split puts every marked word at an odd place.
    if (index % 2 === 0) return part;
    return part.startsWith("`") ? (
      <code key={index} className="font-mono whitespace-nowrap">
        {part.slice(1, -1)}
      </code>
    ) : (
      <b key={index}>{part.slice(2, -2)}</b>
    );
  });
}

/** On phones a fingerprint gets the full width, under its label. */
const ownLine = (value: string) =>
  value.startsWith("SHA256:") ? "max-[560px]:col-span-2" : "";

export function TaskPanel() {
  const brief = useGame((state) => state.brief);
  const titleId = useId();

  return (
    <div aria-live="polite" className="grid min-h-0 bg-cream">
      {brief && (
        // The key makes every new task start at the top.
        <div
          key={brief.task}
          // It scrolls on short screens, so the keyboard must reach it.
          tabIndex={0}
          role="region"
          aria-labelledby={titleId}
          className="-outline-offset-3 focus-visible:outline-ink grid max-h-[46vh] content-start gap-[5px] overflow-y-auto px-4 py-3 min-[561px]:gap-2 min-[561px]:px-[18px] min-[561px]:py-4 min-[900px]:max-h-[52vh] min-[900px]:px-6 min-[900px]:py-[22px] sideways:max-h-none sideways:gap-[5px] sideways:px-4 sideways:py-2.5"
        >
          <h2 id={titleId} className="font-display text-lg leading-[1.1] font-semibold text-balance min-[561px]:text-[21px] min-[900px]:text-[25px] sideways:text-lg">
            {brief.task}
          </h2>
          {/* The key makes a screen reader read a new hint as one sentence. */}
          <p
            key={brief.why}
            className="max-w-[62ch] text-[15px] leading-[1.4] text-pretty min-[561px]:text-base min-[561px]:leading-[1.45] sideways:text-[15px] sideways:leading-[1.4]"
          >
            <RichText text={brief.why} />
          </p>
          <dl className="mt-0.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-0.5 text-[15px]">
            {brief.facts.map(({ label, value, hot }) => (
              <Fragment key={label}>
                <dt className={`font-semibold ${ownLine(value)}`}>{label}</dt>
                <dd
                  className={`font-mono text-sm leading-[1.6] wrap-anywhere ${ownLine(value)} ${
                    hot
                      ? "-ml-[5px] justify-self-start rounded-[5px] bg-sun px-[5px]"
                      : ""
                  }`}
                >
                  {value}
                </dd>
              </Fragment>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
