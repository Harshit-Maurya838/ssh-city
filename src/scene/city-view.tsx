"use client";

import dynamic from "next/dynamic";
import { catchError } from "next/error";
import type { CityProps } from "./city";

const City = dynamic(() => import("./city"), { ssr: false });

/**
 * Without WebGL the Canvas throws, and without a network `City` may not load.
 * The page must keep working. The home page shows no message, because its own
 * text is already there.
 */
const Boundary = catchError(
  ({ level }: Pick<CityProps, "level">) =>
    level !== 0 && (
      // The top padding keeps the text clear of the level buttons.
      <p className="absolute inset-0 grid place-items-center px-6 pt-16 pb-2 text-center font-semibold">
        The 3D view needs WebGL, which this browser has turned off. You can
        still play with the terminal.
      </p>
    ),
);

/** Fills its nearest positioned parent. */
export function CityView(props: CityProps) {
  return (
    <Boundary level={props.level}>
      <div aria-hidden="true" className="absolute inset-0">
        <City {...props} />
      </div>
    </Boundary>
  );
}
