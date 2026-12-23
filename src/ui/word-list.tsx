import { words } from "@/content/words";
import type { LevelId } from "@/sim/types";

/** The words one level teaches. */
export function WordList({ level }: { level: LevelId }) {
  return (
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
  );
}
