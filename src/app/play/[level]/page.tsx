import Link from "next/link";
import { notFound } from "next/navigation";
import { levels } from "@/sim/levels";
import { PlayScreen } from "@/ui/play-screen";

const levelNames = new Map([
  ["1", "Log in"],
  ["2", "Copycat"],
  ["3", "Keys"],
]);

// Without this, unknown levels stream the 404 page with a 200 status.
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return [...levelNames.keys()].map((level) => ({ level }));
}

export default async function PlayPage({ params }: PageProps<"/play/[level]">) {
  const { level } = await params;
  const name = levelNames.get(level);
  if (!name) notFound();
  const playable = levels.find(({ id }) => String(id) === level);
  if (playable) return <PlayScreen level={playable.id} name={name} />;

  return (
    <main className="grid justify-items-start gap-4 p-5">
      <h1 className="font-display text-2xl leading-[1.1] font-semibold">
        {name}
      </h1>
      <p className="text-[19px] leading-[1.4] font-semibold">Coming soon</p>
      <Link
        href="/play/1"
        className="inline-flex min-h-12 items-center rounded-[14px] bg-sun px-6 py-2.5 font-bold hover:bg-[#ffdc66] focus-visible:outline-ink"
      >
        Play level 1
      </Link>
    </main>
  );
}
