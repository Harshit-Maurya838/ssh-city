import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect } from "react";
import { type OrthographicCamera, Vector3 } from "three";
import { ARCHIVE, HOST } from "@/sim/facts";
import type { LevelId } from "@/sim/types";
import type { Pose } from "./driver";
import { noteAt, savedBadgeAt } from "./motion";
import { avoid, placeLabel, type Rect, type Size } from "./place-label";
import {
  ARCHIVE_PLACE,
  BADGE_SIZE,
  GROUND,
  KEY,
  LAPTOP_DOOR,
  LAPTOP_X,
  NOTE,
  PADLOCK,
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
  key: new Vector3(KEY.x, KEY.y + 1.25, KEY.z),
  padlock: new Vector3(PADLOCK.x, PADLOCK.y - 1.05, PADLOCK.z),
  note: new Vector3(NOTE.x, NOTE.y - 0.45, NOTE.z),
  door: new Vector3(LAPTOP_DOOR.x, GROUND + 1.9, LAPTOP_DOOR.z),
  archive: new Vector3(ARCHIVE_PLACE.x - 1.2, GROUND - 0.9, ARCHIVE_PLACE.z + 2.1),
};
type Spot = keyof typeof POINTS;

// Hidden until a frame has put them in place.
const BASE = "invisible absolute top-0 left-0 font-semibold leading-tight";
const TAG_SHAPE = `${BASE} rounded-lg px-2 py-0.5 text-[13px] whitespace-nowrap min-[561px]:px-2.5 min-[561px]:py-[3px] min-[561px]:text-sm`;
const TAG = `${TAG_SHAPE} bg-ink text-cream`;
const SUN_TAG = `${TAG_SHAPE} bg-sun text-ink`;
const BUBBLE = `${BASE} w-max max-w-[140px] rounded-xl bg-white px-2.5 py-[5px] text-sm font-bold after:absolute after:-bottom-[7px] after:left-[calc(50%-7px)] after:border-7 after:border-b-0 after:border-transparent after:border-t-white min-[561px]:max-w-[210px] sideways:max-w-[140px]! min-[561px]:px-3 min-[561px]:py-[7px] min-[561px]:text-[15px]`;

/** The HTML that lies over the Canvas. `LabelRig` shows, fills and moves it. */
export function Labels({
  layerRef,
  level,
}: {
  layerRef: RefObject<HTMLDivElement | null>;
  /** Levels 3 and 4 have other labels in place of those of the badges. */
  level: LevelId;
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
      {level === 3 ? (
        <>
          <div data-spot="key" className={SUN_TAG}>
            Private key: stays here
          </div>
          <div data-spot="padlock" className={SUN_TAG}>
            Public key: give away
          </div>
          <div data-spot="note" className={TAG} />
        </>
      ) : level === 4 ? (
        <>
          <div data-spot="door" className={SUN_TAG}>
            Door 8080
          </div>
          <div data-spot="archive" className={TAG}>
            {ARCHIVE}
          </div>
        </>
      ) : (
        <>
          <div data-spot="badge" className={TAG}>
            Badge the tower shows
          </div>
          <div data-spot="saved" className={TAG}>
            Saved in known_hosts
          </div>
        </>
      )}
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
  // In level 3 no badge is drawn, but the key and padlock fill the same place.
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
    case "key":
      return pose.keySize === 1;
    case "padlock":
      return pose.padlockSize === 1 && pose.padlock === 0;
    case "note":
      return pose.note.size === 1;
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
    if (spot === "note") {
      const name = pose.note.signed ? "Signed note" : "One-time note";
      if (label.textContent !== name) label.textContent = name;
      POINTS.note.copy(noteAt(pose.note.flight)).y -= 0.45;
    }
    const size = { width: label.offsetWidth, height: label.offsetHeight };
    point.copy(POINTS[spot]).project(camera);
    const kind =
      isBubble || spot === "key" || spot === "door"
        ? "bubble"
        : spot === "laptop" || spot === "tower" || spot === "archive"
          ? "tag"
          : "caption";
    let place = placeLabel(point, size, picture, kind);
    // Bubbles and captions never hide a badge, so players can compare them.
    if (isBubble || spot === "badge" || spot === "saved") place = avoid({ ...place, ...size }, badges, picture);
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
