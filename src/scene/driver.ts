import type { SceneEvent, World } from "@/sim/types";

/** The part of the world that decides how the scene looks at the start. */
type Start = Pick<World, "bridgeUp" | "tunnelSealed">;
type Tween = {
  time: number;
  duration: number;
  apply: (progress: number) => void;
  resolve: () => void;
};
export type Driver = ReturnType<typeof createDriver>;
export type Pose = Driver["pose"];

/** The longest step in seconds, so a slow frame doesn't skip an animation. */
const MAX_STEP = 0.1;

const prefersCalm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Plays scene events by changing `pose`. The 3D parts read it in `useFrame`. */
export function createDriver(
  start: Start,
  requestFrame: () => void,
  isCalm = prefersCalm,
) {
  const tweens = new Set<Tween>();
  /** The numbers go from 0 (lowered, open) to 1 (raised, sealed). */
  const pose = { bridge: 0, rising: false, tunnel: 0, sealing: false };
  let stopped = false;

  function setPose({ bridgeUp, tunnelSealed }: Start) {
    pose.rising = bridgeUp;
    pose.sealing = tunnelSealed;
    pose.bridge = bridgeUp ? 1 : 0;
    pose.tunnel = tunnelSealed ? 1 : 0;
  }
  setPose(start);

  function tween(duration: number, apply: Tween["apply"]) {
    if (stopped || isCalm()) {
      apply(1);
      requestFrame();
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      tweens.add({ time: 0, duration, apply, resolve });
      requestFrame();
    });
  }

  function move(part: "bridge" | "tunnel", to: number, duration: number) {
    const from = pose[part];
    return tween(duration, (progress) => {
      pose[part] = from + (to - from) * progress;
    });
  }

  return {
    pose: pose as Readonly<typeof pose>,

    /** Resolves when the animation ends. */
    async play(event: SceneEvent): Promise<void> {
      switch (event.type) {
        case "bridge":
          pose.rising = event.up;
          return move("bridge", event.up ? 1 : 0, event.up ? 1100 : 700);
        case "tunnel":
          pose.sealing = event.sealed;
          return move("tunnel", event.sealed ? 1 : 0, event.sealed ? 1000 : 400);
        // Not animated yet, so the game goes straight on.
        case "badge":
        case "save-badge":
        case "forget-badge":
        case "say":
        case "enter-tower":
        case "reveal-impostor":
        case "restore-tower":
        case "make-keys":
        case "send-padlock":
        case "sign-note":
          return;
        default:
          event satisfies never;
      }
    },

    /**
     * Jumps to the start of a new run. Old tweens never resolve, so an
     * animation with several parts can't go on in the new run.
     */
    reset(world: Start) {
      tweens.clear();
      stopped = false;
      setPose(world);
      requestFrame();
    },

    /** Call once per frame, with the seconds since the last one. */
    tick(seconds: number) {
      const step = Math.min(seconds, MAX_STEP) * 1000;
      for (const item of tweens) {
        item.time += step;
        const progress = Math.min(1, item.time / item.duration);
        item.apply(progress);
        if (progress === 1) {
          tweens.delete(item);
          item.resolve();
        }
      }
      if (tweens.size) requestFrame();
    },

    /** For when the 3D view goes away: ends everything, so no beat waits forever. */
    stop() {
      stopped = true;
      for (const { apply, resolve } of tweens) {
        apply(1);
        resolve();
      }
      tweens.clear();
    },
  };
}
