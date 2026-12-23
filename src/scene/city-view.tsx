"use client";

import dynamic from "next/dynamic";
import { catchError } from "next/error";
import type { SceneLevel } from "./city";

const City = dynamic(() => import("./city"), { ssr: false });

/** Without WebGL the Canvas throws. The terminal must keep working. */
const Boundary = catchError(() => (
  <p className="absolute inset-0 grid place-items-center p-6 text-center font-semibold">
    The 3D view needs WebGL, which this browser has turned off. You can still
    play with the terminal.
  </p>
));

/** Fills its nearest positioned parent. */
export function CityView({ level }: { level: SceneLevel }) {
  return (
    <Boundary>
      <div aria-hidden="true" className="absolute inset-0">
        <City level={level} />
      </div>
    </Boundary>
  );
}
