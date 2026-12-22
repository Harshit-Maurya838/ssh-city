import { notFound } from "next/navigation";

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
  const name = levelNames.get((await params).level);
  if (!name) notFound();

  return (
    <main className="p-5">
      <h1 className="font-display text-2xl leading-[1.1] font-semibold">
        {name}
      </h1>
    </main>
  );
}
