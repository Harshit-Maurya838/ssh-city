import { levels } from "@/sim/levels";
import type { LevelId } from "@/sim/types";
import { PlayScreen } from "@/ui/play-screen";

const NAMES: Record<LevelId, string> = { 1: "Log in", 2: "Copycat", 3: "Keys" };

/** Any other level gets a 404, so the page only ever sees a real level. */
export const dynamicParams = false;

export function generateStaticParams() {
  return levels.map(({ id }) => ({ level: String(id) }));
}

export default async function PlayPage({ params }: PageProps<"/play/[level]">) {
  const level = Number((await params).level) as LevelId;
  return <PlayScreen level={level} name={NAMES[level]} />;
}
