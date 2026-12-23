import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect } from "react";
import { type OrthographicCamera, Vector3 } from "three";
import { HOST } from "@/sim/facts";
import type { Pose } from "./driver";
import { savedBadgeAt } from "./motion";
import { avoid, placeLabel, type Rect, type Size } from "./place-label";
import {
  BADGE_SIZE,
  GROUND,
  LAPTOP_X,
  SAVED_BADGE,
  SERVER_X,
  TOWER_BADGE,
} from "./places";

const POINTS = {
  laptop: new Vector3(LAPTOP_X - 0.4, GROUND - 0.9, 3.2),
  tower: new Vector3(SERVER_X - 0.2, GROUND - 0.9, 3.5),
  guard: new Vector3(SERVER_X - 1.75, GROUND + 2.15, 1.02),
  spy: new Vector3(0.2, 2.3, 5.4),
  badge: new Vector3(TOWER_BADGE.x, TOWER_BADGE.y - 1.5, TOWER_BADGE.z),
  saved: new Vector3(SAVED_BADGE.x, SAVED_BADGE.y - 1.5, SAVED_BADGE.z),
};
type Spot = keyof typeof POINTS;

// Hidden until a frame has put them in place.
const BASE = "invisible absolute top-0 left-0 font-semibold leading-tight";
const TAG = `${BASE} rounded-lg bg-ink px-2 py-0.5 text-[13px] whitespace-nowrap text-cream min-[561px]:px-2.5 min-[561px]:py-[3px] min-[561px]:text-sm`;
const BUBBLE = `${BASE} w-max max-w-[140px] rounded-xl bg-white px-2.5 py-[5px] text-sm font-bold after:absolute after:-bottom-[7px] after:left-[calc(50%-7px)] after:border-7 after:border-b-0 after:border-transparent after:border-t-white min-[561px]:max-w-[210px] sideways:max-w-[140px]! min-[561px]:px-3 min-[561px]:py-[7px] min-[561px]:text-[15px]`;

/** The HTML that lies over the Canvas. `LabelRig` shows, fills and moves it. */
export function Labels({
  layerRef,
}: {
  layerRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      ref={layerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div data-spot="laptop" className={TAG}>
        Your laptop
      </div>
      <div
        data-spot="tower"
        className={`${TAG} data-caught:bg-red data-caught:text-white`}
      >
        {HOST}
      </div>
      <div data-spot="badge" className={TAG}>
        Badge the tower shows
      </div>
      <div data-spot="saved" className={TAG}>
        Saved in known_hosts
      </div>
      <div data-spot="guard" className={BUBBLE} />
      <div data-spot="spy" className={BUBBLE} />
    </div>
  );
}

const point = new Vector3();

/** The squares on the screen that the badges fill. */
function badgeRects(pose: Pose, camera: OrthographicCamera, picture: Size) {
  const unit = (picture.width * camera.zoom) / (camera.right - camera.left);
  const side = BADGE_SIZE * unit;
  const spots = [];
  if (pose.badge.size > 0) spots.push(TOWER_BADGE);
  if (pose.saved !== null) spots.push(savedBadgeAt(pose.saved));
  return spots.map((spot): Rect => {
    point.copy(spot).project(camera);
    return {
      x: (point.x * 0.5 + 0.5) * picture.width - side / 2,
      y: (-point.y * 0.5 + 0.5) * picture.height - side / 2,
      width: side,
      height: side,
    };
  });
}

function isShown(spot: Spot, pose: Pose) {
  switch (spot) {
    case "guard":
    case "spy":
      return pose.says[spot] !== null;
    case "badge":
      return pose.badge.labelled;
    case "saved":
      return pose.saved === 1 && pose.savedSize === 1;
    default:
      return true;
  }
}

function placeAll(
  layer: HTMLElement,
  pose: Pose,
  camera: OrthographicCamera,
  picture: Size,
) {
  const badges = badgeRects(pose, camera, picture);
  for (const label of layer.children) {
    if (!(label instanceof HTMLElement)) continue;
    const spot = label.dataset.spot as Spot;
    const shown = isShown(spot, pose);
    label.style.visibility = shown ? "visible" : "hidden";
    if (!shown) continue;

    const isBubble = spot === "guard" || spot === "spy";
    if (isBubble && label.textContent !== pose.says[spot]) {
      label.textContent = pose.says[spot];
    }
    if (spot === "tower") {
      const caught = pose.reveal > 0;
      const name = caught ? "Impostor" : HOST;
      if (label.textContent !== name) {
        label.textContent = name;
        label.toggleAttribute("data-caught", caught);
      }
    }
    const size = { width: label.offsetWidth, height: label.offsetHeight };
    point.copy(POINTS[spot]).project(camera);
    const kind = isBubble
      ? "bubble"
      : spot === "badge" || spot === "saved"
        ? "caption"
        : "tag";
    let place = placeLabel(point, size, picture, kind);
    // Bubbles and captions never hide a badge, so players can compare them.
    if (kind !== "tag") place = avoid({ ...place, ...size }, badges, picture);
    label.style.transform = `translate(${Math.round(place.x)}px, ${Math.round(place.y)}px)`;
  }
}

/** Lives inside the Canvas, after the camera, and keeps labels on their points. */
export function LabelRig({
  layerRef,
  pose,
}: {
  layerRef: RefObject<HTMLDivElement | null>;
  pose: Pose;
}) {
  const invalidate = useThree((state) => state.invalidate);

  // A late font changes a label's size, so place it again.
  useEffect(() => {
    const observer = new ResizeObserver(() => invalidate());
    for (const label of layerRef.current?.children ?? []) observer.observe(label);
    return () => observer.disconnect();
  }, [layerRef, invalidate]);

  useFrame(({ camera, size }) => {
    if (layerRef.current) {
      placeAll(layerRef.current, pose, camera as OrthographicCamera, size);
    }
  });
  return null;
}
