import type { SceneEvent, World } from "@/sim/types";
import { back, mix, settle, smooth } from "./motion";
import { AT_DOOR, INSIDE, PLAYER_HOME, TURN } from "./places";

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
/** How long a speech bubble or the caught impostor stays, in milliseconds. */
const READING_TIME = 2000;
/** How long the note or the parcel rests before the next thing happens to it. */
const NOTE_TIME = 700;

let query: MediaQueryList | undefined;
export const calmQuery = () =>
  (query ??= window.matchMedia("(prefers-reduced-motion: reduce)"));

/** Plays scene events by changing `pose`. The 3D parts read it in `useFrame`. */
export function createDriver(
  start: World,
  requestFrame: () => void,
  isCalm = () => calmQuery().matches,
) {
  const tweens = new Set<Tween>();
  const startingPose = ({
    bridgeUp,
    tunnelSealed,
    knownHost,
    impostor,
    hasKeyPair,
    padlockOnTower,
    forward,
  }: World) => ({
    /** From 0 (lowered, open) to 1 (raised, sealed). */
    bridge: bridgeUp ? 1 : 0,
    rising: bridgeUp,
    tunnel: tunnelSealed ? 1 : 0,
    sealing: tunnelSealed,
    badge: { from: "real" as "real" | "fake", size: 0, labelled: false },
    /** The saved badge, from 0 (at the tower) to 1 (at the laptop). */
    saved: knownHost === "real" ? 1 : (null as number | null),
    savedSize: 1,
    /** Which of the two towers stands on the island. */
    impostor,
    /** How far the impostor is caught: from 0 to 1 it turns red. */
    reveal: 0,
    /** The tower's tilt in radians. */
    lean: 0,
    /** From 0 (the tower stands) to 1 (it is under the sea). */
    sunk: 0,
    keySize: hasKeyPair ? 1 : 0,
    /** How far the key bends down to sign. It never moves sideways. */
    keyDip: 0,
    padlockSize: hasKeyPair ? 1 : 0,
    /** The padlock, from 0 (at the laptop) to 1 (by the tower's door). */
    padlock: padlockOnTower ? 1 : 0,
    /** The padlock's bow, from 0 (locked) to 1 (open). */
    shackle: 0,
    /** The note a login signs. `flight` goes from the laptop (0) to the door (1). */
    note: { size: 0, signed: false, flight: 0 },
    /** Door 8080 and its small tunnel, from 0 (closed) to 1 (open). */
    forward: forward ? 1 : 0,
    /** `flight` goes from the laptop (0) to the end of the path (1). */
    parcel: { size: 0, page: false, flight: 0, to: "archive" as "archive" | "tower" },
    says: { guard: null as string | null, spy: null as string | null },
    player: { ...PLAYER_HOME, walking: false, visible: true },
    /** Door 22, from 0 (closed) to 1 (open). */
    door: 0,
    /** Where the camera is turning to. */
    turn: TURN.start,
    /** Seconds of idle life. Always 0 with reduced motion. */
    time: 0,
  });
  /** Always the same object, because the 3D parts hold on to it. */
  const pose = startingPose(start);
  let stopped = false;
  /** Resolves when the last speech bubble has been up long enough. */
  let reading = Promise.resolve();

  function tween(duration: number, apply: Tween["apply"]) {
    if (stopped || isCalm()) {
      apply(1);
      requestFrame();
      return Promise.resolve();
    }
    return run(duration, apply);
  }

  function run(duration: number, apply: Tween["apply"]) {
    return new Promise<void>((resolve) => {
      tweens.add({ time: 0, duration, apply, resolve });
      requestFrame();
    });
  }

  type Part =
    | "bridge"
    | "tunnel"
    | "door"
    | "sunk"
    | "lean"
    | "savedSize"
    | "keySize"
    | "padlockSize"
    | "padlock"
    | "shackle"
    | "forward";

  function move(part: Part, to: number, duration: number, ease = (t: number) => t) {
    const from = pose[part];
    return tween(duration, (progress) => {
      pose[part] = mix(from, to, ease(progress));
    });
  }

  async function walk(to: number, duration: number) {
    const { player } = pose;
    const { x, z } = player;
    player.turn = Math.PI / 2;
    player.walking = true;
    await tween(duration, (progress) => {
      player.x = mix(x, to, progress);
      // First step into the middle of the bridge.
      player.z = mix(z, 0, Math.min(1, progress * 4));
    });
    player.walking = false;
  }

  async function enterTower() {
    await walk(AT_DOOR, (AT_DOOR - pose.player.x) * 230);
    await move("door", 1, 600, smooth);
    await walk(INSIDE, 500);
    pose.player.visible = false;
    await move("door", 0, 600, smooth);
  }

  async function revealImpostor() {
    await tween(700, (progress) => {
      pose.reveal = progress;
      pose.lean =
        Math.sin(progress * 18) * 0.03 * (1 - progress) + 0.04 * progress;
    });
    await hold();
  }

  async function restoreTower() {
    await Promise.all([
      move("sunk", 1, 1300, smooth),
      move("lean", -0.1, 1300, smooth),
    ]);
    pose.impostor = false;
    pose.reveal = 0;
    pose.lean = 0;
    await move("sunk", 0, 1300, settle);
  }

  async function forgetBadge() {
    // A saved fake badge never flew to the laptop, so there is nothing to show.
    if (pose.saved === null) return;
    await move("savedSize", 0, 500, smooth);
    pose.saved = null;
    pose.savedSize = 1;
    requestFrame();
  }

  async function makeKeys() {
    await move("keySize", 1, 500, back);
    await move("padlockSize", 1, 500, back);
  }

  /** Only the note crosses. The key bends down to it and stays at the laptop. */
  async function signNote() {
    const { note } = pose;
    note.size = 1;
    requestFrame();
    await hold(NOTE_TIME);
    await tween(450, (progress) => {
      pose.keyDip = Math.sin(progress * Math.PI);
    });
    note.signed = true;
    requestFrame();
    await hold(NOTE_TIME);
    await tween(1700, (progress) => {
      note.flight = smooth(progress);
    });
    await hold(NOTE_TIME);
    await Promise.all([
      tween(400, (progress) => {
        note.size = 1 - progress;
      }),
      move("shackle", 1, 400),
    ]);
  }

  /** A parcel without a page is lost where the way ends. */
  async function sendParcel(to: "archive" | "tower", page: boolean) {
    const { parcel } = pose;
    const travel = (from: number, end: number) =>
      tween(to === "archive" ? 3000 : 2000, (progress) => {
        parcel.flight = mix(from, end, smooth(progress));
      });
    Object.assign(parcel, { size: 1, page: false, flight: 0, to });
    requestFrame();
    await hold(NOTE_TIME);
    await Promise.all([move("door", 1, 600, smooth), travel(0, 1)]);
    await hold(NOTE_TIME);
    if (page) {
      parcel.page = true;
      await travel(1, 0);
      await hold(NOTE_TIME);
    }
    await Promise.all([
      tween(400, (progress) => {
        parcel.size = 1 - progress;
      }),
      move("door", 0, 600, smooth),
    ]);
  }

  /** Reading takes time with reduced motion too, so this is not a tween. */
  const hold = (duration = READING_TIME) =>
    stopped ? Promise.resolve() : run(duration, () => {});

  async function say(who: "guard" | "spy", text: string | null) {
    if (text === null) await reading;
    else reading = hold();
    pose.says[who] = text;
    requestFrame();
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
        case "badge": {
          const { badge } = pose;
          badge.labelled = false;
          badge.from = event.from;
          badge.size = 0;
          if (event.show) {
            await tween(500, (progress) => {
              badge.size = back(progress);
            });
            badge.labelled = true;
          }
          return requestFrame();
        }
        case "save-badge":
          pose.badge.labelled = false;
          // Only the real badge is a safe thing to keep, so only it flies.
          if (pose.badge.from === "fake") return requestFrame();
          return tween(1100, (progress) => {
            pose.saved = smooth(progress);
          });
        case "say":
          return say(event.who, event.text);
        case "enter-tower":
          return enterTower();
        case "forget-badge":
          return forgetBadge();
        case "reveal-impostor":
          return revealImpostor();
        case "restore-tower":
          return restoreTower();
        case "make-keys":
          return makeKeys();
        case "send-padlock":
          return move("padlock", 1, 1700, smooth);
        case "sign-note":
          return signNote();
        case "forward":
          return move("forward", event.open ? 1 : 0, 700, smooth);
        case "parcel":
          return sendParcel(event.to, event.page);
        case "pause":
          return hold();
        default:
          event satisfies never;
      }
    },

    /**
     * Jumps to the start of a new run. Old tweens never resolve, so an
     * animation with several parts can't go on in the new run.
     */
    reset(world: World) {
      tweens.clear();
      stopped = false;
      reading = Promise.resolve();
      // Boats and clouds don't belong to a run, so their time goes on.
      Object.assign(pose, startingPose(world), { time: pose.time });
      requestFrame();
    },

    turnTo(angle: number) {
      pose.turn = Math.min(TURN.max, Math.max(TURN.min, angle));
      requestFrame();
    },

    /** Call once per frame, with the seconds since the last one. */
    tick(seconds: number) {
      const step = Math.min(seconds, MAX_STEP) * 1000;
      pose.time = isCalm() ? 0 : pose.time + step / 1000;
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
