import type { Metadata } from "next";
import { levelNames } from "@/content/level-names";
import { levels } from "@/sim/levels";
import type { LevelId } from "@/sim/types";
import { PlayScreen } from "@/ui/play-screen";

const DESCRIPTIONS: Record<LevelId, string> = {
  1: "Type your first SSH command, check the server’s fingerprint and log in.",
  2: "The server’s fingerprint has changed. Find out why before you type your password.",
  3: "Make a key pair, put the public key on the server and log in without a password.",
  4: "Open an SSH tunnel and read a web page that only the server can reach.",
};

/** Any other level gets a 404, so the page only ever sees a real level. */
export const dynamicParams = false;

export function generateStaticParams() {
  return levels.map(({ id }) => ({ level: String(id) }));
}

export async function generateMetadata({
  params,
}: PageProps<"/play/[level]">): Promise<Metadata> {
  const level = Number((await params).level) as LevelId;
  return {
    title: `Level ${level}: ${levelNames[level]}`,
    description: DESCRIPTIONS[level],
    alternates: { canonical: `/play/${level}` },
  };
}

export default async function PlayPage({ params }: PageProps<"/play/[level]">) {
  const level = Number((await params).level) as LevelId;
  return <PlayScreen level={level} />;
}
