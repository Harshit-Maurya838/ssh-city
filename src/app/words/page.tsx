import type { Metadata } from "next";
import Link from "next/link";
import { levelNames } from "@/content/level-names";
import { words } from "@/content/words";
import { levels } from "@/sim/levels";

export const metadata: Metadata = {
  title: "SSH words",
  description: `${words.length} SSH words in simple English, from known_hosts to passphrase. Each one has a short example.`,
  alternates: { canonical: "/words" },
};

export default function WordsPage() {
  return (
    <main className="grid gap-8">
      <h1 className="font-display text-[clamp(32px,7vw,48px)] leading-[1.1] font-extrabold">
        Words
      </h1>
      {levels.map(({ id }) => (
        <section key={id} aria-labelledby={`level-${id}`}>
          <h2
            id={`level-${id}`}
            className="mb-2 font-display text-[21px] leading-[1.1] font-semibold"
          >
            {levelNames[id]}
          </h2>
          <dl>
            {words
              .filter((word) => word.level === id)
              .map(({ slug, term, meaning }) => (
                <div key={slug} className="pb-3">
                  <dt>
                    <Link
                      href={`/words/${slug}`}
                      className="inline-flex min-h-11 min-w-11 items-center text-[17px] font-bold underline underline-offset-4 focus-visible:outline-ink"
                    >
                      {term}
                    </Link>
                  </dt>
                  <dd className="leading-[1.45]">{meaning}</dd>
                </div>
              ))}
          </dl>
        </section>
      ))}
    </main>
  );
}
