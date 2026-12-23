import type { Metadata } from "next";
import Link from "next/link";
import { levelNames } from "@/content/level-names";
import { words } from "@/content/words";

/** Any other word gets a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return words.map(({ slug }) => ({ slug }));
}

const findWord = (slug: string) => words.find((word) => word.slug === slug)!;

export async function generateMetadata({
  params,
}: PageProps<"/words/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { term, meaning } = findWord(slug);
  return {
    title: `${term} explained`,
    description: meaning,
    alternates: { canonical: `/words/${slug}` },
  };
}

export default async function WordPage({ params }: PageProps<"/words/[slug]">) {
  const { slug } = await params;
  const { term, meaning, level, example, related } = findWord(slug);

  return (
    <main className="grid justify-items-start gap-7">
      <h1 className="font-display text-[clamp(32px,7vw,48px)] leading-[1.1] font-extrabold wrap-anywhere">
        {term}
      </h1>
      <p className="text-[19px] leading-[1.4] font-semibold">{meaning}</p>
      <section className="grid w-full gap-3">
        <h2 className="font-display text-[21px] leading-[1.1] font-semibold">
          Example
        </h2>
        {example.code && (
          <p className="rounded-xl bg-ink px-3.5 py-2.5 font-mono text-[15px] wrap-anywhere text-sun">
            {example.code}
          </p>
        )}
        <p>{example.text}</p>
      </section>
      <section className="grid gap-3">
        <h2 className="font-display text-[21px] leading-[1.1] font-semibold">
          Related words
        </h2>
        <ul className="flex flex-wrap gap-2">
          {words
            .filter((word) => related.includes(word.slug))
            .map((word) => (
              <li key={word.slug}>
                <Link
                  href={`/words/${word.slug}`}
                  className="inline-flex min-h-11 items-center rounded-[11px] bg-ink px-3.5 font-semibold text-cream hover:bg-ink2 focus-visible:outline-ink"
                >
                  {word.term}
                </Link>
              </li>
            ))}
        </ul>
      </section>
      <Link
        href={`/play/${level}`}
        className="inline-flex min-h-12 items-center rounded-[14px] bg-sun px-6 py-2.5 font-bold hover:bg-[#ffdc66] focus-visible:outline-ink"
      >
        Play level {level}: {levelNames[level]}
      </Link>
    </main>
  );
}
