import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect } from "react";
import { type Camera, Vector3 } from "three";
import { HOST } from "@/sim/facts";
import { GROUND, LAPTOP_X, SERVER_X } from "./parts";
import { placeLabel, type Size } from "./place-label";

export type Says = { guard?: string | null; spy?: string | null };

const POINTS = {
  laptop: new Vector3(LAPTOP_X - 0.4, GROUND - 0.9, 3.2),
  tower: new Vector3(SERVER_X - 0.2, GROUND - 0.9, 3.5),
  guard: new Vector3(SERVER_X - 1.75, GROUND + 2.15, 1.02),
  spy: new Vector3(0.2, 2.3, 5.4),
};
type Spot = keyof typeof POINTS;

// Hidden until the first frame has put them in place.
const BASE = "invisible absolute top-0 left-0 font-semibold leading-tight";
const TAG = `${BASE} rounded-lg bg-ink px-2 py-0.5 text-[13px] whitespace-nowrap text-cream min-[561px]:px-2.5 min-[561px]:py-[3px] min-[561px]:text-sm`;
const BUBBLE = `${BASE} w-max max-w-[210px] rounded-xl bg-white px-2.5 py-[5px] text-sm font-bold after:absolute after:-bottom-[7px] after:left-[calc(50%-7px)] after:border-7 after:border-b-0 after:border-transparent after:border-t-white min-[561px]:px-3 min-[561px]:py-[7px] min-[561px]:text-[15px]`;

/** The HTML that lies over the Canvas. `LabelRig` moves it. */
export function Labels({
  layerRef,
  says,
}: {
  layerRef: RefObject<HTMLDivElement | null>;
  says: Says;
}) {
  return (
    <div
      ref={layerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div data-spot="laptop" className={TAG}>
        Your laptop
      </div>
      <div data-spot="tower" className={TAG}>
        {HOST}
      </div>
      {says.guard && (
        <div key={says.guard} data-spot="guard" className={BUBBLE}>
          {says.guard}
        </div>
      )}
      {says.spy && (
        <div key={says.spy} data-spot="spy" className={BUBBLE}>
          {says.spy}
        </div>
      )}
    </div>
  );
}

const point = new Vector3();

function placeAll(layer: HTMLElement, camera: Camera, picture: Size) {
  for (const label of layer.children) {
    if (!(label instanceof HTMLElement)) continue;
    const spot = label.dataset.spot as Spot;
    point.copy(POINTS[spot]).project(camera);
    const { x, y } = placeLabel(
      point,
      { width: label.offsetWidth, height: label.offsetHeight },
      picture,
      spot === "guard" || spot === "spy" ? "bubble" : "tag",
    );
    label.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    label.style.visibility = "visible";
  }
}

/** Lives inside the Canvas, after the camera, and keeps labels on their points. */
export function LabelRig({
  layerRef,
  says,
}: {
  layerRef: RefObject<HTMLDivElement | null>;
  says: Says;
}) {
  const invalidate = useThree((state) => state.invalidate);

  // A new text or a late font changes a label's size, so place it again.
  useEffect(() => {
    const observer = new ResizeObserver(() => invalidate());
    for (const label of layerRef.current?.children ?? []) observer.observe(label);
    return () => observer.disconnect();
  }, [layerRef, says.guard, says.spy, invalidate]);

  useFrame(({ camera, size }) => {
    if (layerRef.current) placeAll(layerRef.current, camera, size);
  });
  return null;
}
