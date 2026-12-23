import type { Metadata } from "next";
import Link from "next/link";
import { CityView } from "@/scene/city-view";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <main className="relative flex min-h-dvh flex-col justify-end pt-8 pb-[clamp(28px,6vh,64px)] min-[900px]:justify-start min-[900px]:pt-[clamp(76px,15vh,150px)] sideways:justify-center sideways:py-4">
      <CityView level={0} bridgeUp tunnelSealed />
      {/* The sea behind the text keeps it readable when the city is there too. */}
      <div className="relative grid max-w-[640px] bg-sea shadow-[0_0_16px_16px_var(--color-sea)] justify-items-start gap-4 px-[clamp(20px,5vw,64px)] min-[900px]:max-w-[600px] sideways:max-w-[46vw] sideways:gap-3 sideways:pr-3">
        <h1 className="font-display text-[clamp(40px,7.5vw,76px)] leading-[1.1] font-extrabold tracking-[-0.03em] text-balance sideways:text-[40px]">
          SSH City
        </h1>
        <p className="max-w-[30em] text-[19px] leading-[1.4] font-semibold sideways:text-base sideways:leading-[1.35]">
          Learn SSH by typing real commands and watching a town react. Cross a
          bridge, catch an impostor, make your first key.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/play/1"
            className="inline-flex min-h-12 items-center rounded-[14px] bg-sun px-6 py-2.5 font-bold hover:bg-[#ffdc66] focus-visible:outline-ink"
          >
            Play level 1
          </Link>
          <Link
            href="/words"
            className="inline-flex min-h-12 items-center rounded-[14px] bg-cream px-[18px] py-2.5 font-bold focus-visible:outline-ink"
          >
            Words
          </Link>
        </div>
        <small className="text-sm font-semibold">
          4 short levels. Drag the city to turn it. Nothing here connects to a
          real server.
        </small>
      </div>
    </main>
  );
}
