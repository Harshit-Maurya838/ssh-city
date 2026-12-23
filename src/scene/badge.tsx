import { useFrame } from "@react-three/fiber";
import { type RefObject, useRef } from "react";
import type { Group } from "three";
import type { Pose } from "./driver";
import { Merged } from "./merged";
import { savedBadgeAt } from "./motion";
import { Solid, unitBox } from "./parts";
import { BADGE_SIZE, TOWER_BADGE } from "./places";

/** Fingerprints as tiles, a cousin of OpenSSH's randomart. */
const PATTERNS = {
  real: ["10101", "01110", "11011", "01110", "10001"],
  fake: ["10101", "11011", "10101", "01110", "11011"],
};

function Badge({
  pattern,
  ref,
}: {
  pattern: keyof typeof PATTERNS;
  ref: RefObject<Group | null>;
}) {
  return (
    <group ref={ref} visible={false}>
      <Merged>
        <Solid
          geometry={unitBox}
          paint="ink"
          position-z={-0.12}
          scale={[BADGE_SIZE, BADGE_SIZE, 0.14]}
          castShadow={false}
        />
        {PATTERNS[pattern].flatMap((row, y) =>
          [...row].map((tile, x) => (
            <Solid
              key={`${x} ${y}`}
              geometry={unitBox}
              paint={tile === "1" ? "sun" : "teal2"}
              position={[(x - 2) * 0.45, (2 - y) * 0.45, 0]}
              scale={[0.4, 0.4, 0.16]}
              castShadow={false}
            />
          )),
        )}
      </Merged>
    </group>
  );
}

/** The badge the tower shows, and the copy that flies to the laptop. */
export function Badges({ pose }: { pose: Pose }) {
  const real = useRef<Group>(null);
  const fake = useRef<Group>(null);
  const saved = useRef<Group>(null);

  useFrame(({ camera }) => {
    for (const [from, { current: badge }] of [
      ["real", real],
      ["fake", fake],
    ] as const) {
      if (!badge) continue;
      badge.visible = pose.badge.from === from && pose.badge.size > 0;
      badge.position.copy(TOWER_BADGE);
      badge.scale.setScalar(Math.max(0.001, pose.badge.size));
      badge.quaternion.copy(camera.quaternion);
    }
    if (saved.current) {
      saved.current.visible = pose.saved !== null;
      saved.current.scale.setScalar(Math.max(0.001, pose.savedSize));
      saved.current.position.copy(savedBadgeAt(pose.saved ?? 0));
      saved.current.quaternion.copy(camera.quaternion);
    }
  });

  return (
    <>
      <Badge ref={real} pattern="real" />
      <Badge ref={fake} pattern="fake" />
      <Badge ref={saved} pattern="real" />
    </>
  );
}
