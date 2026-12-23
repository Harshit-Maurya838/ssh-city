import { expect, test, vi } from "vitest";
import { createDriver } from "./driver";
import { keyAt, parcelAt } from "./motion";
import { KEY } from "./places";

const LOWERED = {
  bridgeUp: false,
  tunnelSealed: false,
  knownHost: "none",
  impostor: false,
  hasKeyPair: false,
  padlockOnTower: false,
  forward: null,
} as const;
const RAISED = { ...LOWERED, bridgeUp: true };
const UP = { type: "bridge", up: true } as const;

function setup({ calm = false } = {}) {
  const requestFrame = vi.fn();
  const driver = createDriver(LOWERED, requestFrame, () => calm);
  /** Plays the bridge event and tells when its promise resolves. */
  const raise = () => {
    const done = vi.fn();
    void driver.play(UP).then(done);
    return done;
  };
  return { driver, requestFrame, raise };
}
const settle = () => new Promise((resolve) => setTimeout(resolve));

test("play resolves only when the animation ends", async () => {
  const { driver, requestFrame, raise } = setup();
  const done = raise();
  expect(requestFrame).toHaveBeenCalledTimes(1);

  for (let frame = 0; frame < 10; frame++) driver.tick(0.1);
  await settle();
  expect(driver.pose.bridge).toBeCloseTo(10 / 11);
  expect(done).not.toHaveBeenCalled();

  driver.tick(0.1);
  await settle();
  expect(driver.pose.bridge).toBe(1);
  expect(done).toHaveBeenCalled();

  // Nothing moves any more, so nothing asks for another frame.
  requestFrame.mockClear();
  driver.tick(0.1);
  expect(requestFrame).not.toHaveBeenCalled();
});

test("a slow frame counts as 0.1 seconds", () => {
  const { driver, raise } = setup();
  raise();
  driver.tick(30);
  expect(driver.pose.bridge).toBeCloseTo(1 / 11);
});

test("a reset drops running tweens and takes the new starting pose", async () => {
  const { driver, raise } = setup();
  const done = raise();
  driver.tick(0.1);
  driver.reset(LOWERED);
  for (let frame = 0; frame < 20; frame++) driver.tick(0.1);
  await settle();
  expect(driver.pose).toMatchObject({ bridge: 0, tunnel: 0 });
  expect(done).not.toHaveBeenCalled();

  driver.reset(RAISED);
  expect(driver.pose).toMatchObject({ bridge: 1, tunnel: 0 });
});

test("with reduced motion an animation jumps to its end", async () => {
  const { driver, requestFrame } = setup({ calm: true });
  await driver.play(UP);
  expect(driver.pose.bridge).toBe(1);
  expect(requestFrame).toHaveBeenCalled();
});

test("stop ends every animation, and a reset starts the driver again", async () => {
  const { driver, raise } = setup();
  const done = raise();
  driver.stop();
  await settle();
  expect(done).toHaveBeenCalled();
  await driver.play({ type: "bridge", up: false });
  expect(driver.pose.bridge).toBe(0);

  driver.reset(LOWERED);
  const again = raise();
  await settle();
  expect(again).not.toHaveBeenCalled();
});

/** Runs frames until everything has ended, and lets sequences go on. */
async function finish(driver: ReturnType<typeof createDriver>, seconds = 10) {
  for (let time = 0; time < seconds; time += 0.1) {
    driver.tick(0.1);
    await settle();
  }
}

test("the badge appears, and a copy of it lands on the laptop", async () => {
  const { driver } = setup();
  const { pose } = driver;
  void driver.play({ type: "badge", show: true, from: "real" });
  expect(pose.badge.labelled).toBe(false);
  await finish(driver, 1);
  expect(pose.badge).toEqual({ from: "real", size: 1, labelled: true });

  void driver.play({ type: "save-badge" });
  driver.tick(0.1);
  expect(pose.saved).toBeGreaterThan(0);
  await finish(driver, 2);
  expect(pose.saved).toBe(1);
  expect(pose.badge.labelled).toBe(false);

  await driver.play({ type: "badge", show: false, from: "real" });
  expect(pose.badge.size).toBe(0);
  expect(pose.saved).toBe(1);
});

test("a bubble stays long enough to read, also with reduced motion", async () => {
  for (const calm of [false, true]) {
    const { driver } = setup({ calm });
    await driver.play({ type: "say", who: "guard", text: "Welcome." });
    const closed = driver.play({ type: "say", who: "guard", text: null });
    await finish(driver, 1.5);
    expect(driver.pose.says.guard).toBe("Welcome.");
    await finish(driver, 1);
    await closed;
    expect(driver.pose.says.guard).toBeNull();
  }
});

test("the player waits for the door, goes in and closes it", async () => {
  const { driver } = setup();
  const { pose } = driver;
  const done = vi.fn();
  void driver.play({ type: "enter-tower" }).then(done);
  await finish(driver, 2);
  expect(pose.door).toBe(0);
  expect(pose.player).toMatchObject({ walking: true, visible: true, z: 0 });
  await finish(driver, 5);
  expect(done).toHaveBeenCalled();
  expect(pose.player.visible).toBe(false);
  expect(pose.door).toBe(0);

  driver.reset(LOWERED);
  expect(driver.pose).toBe(pose);
  expect(pose.player).toMatchObject({ x: -4.65, visible: true });
});

test("a reset in the middle of walking in stops the whole sequence", async () => {
  const { driver } = setup();
  void driver.play({ type: "enter-tower" });
  await finish(driver, 1);
  driver.reset(LOWERED);
  await finish(driver, 5);
  expect(driver.pose.player).toMatchObject({ x: -4.65, visible: true });
});

test("stop finishes a sequence and an open bubble", async () => {
  const { driver } = setup();
  await driver.play({ type: "say", who: "spy", text: "Hm" });
  const closed = driver.play({ type: "say", who: "spy", text: null });
  const entered = driver.play({ type: "enter-tower" });
  driver.stop();
  await Promise.all([closed, entered]);
  expect(driver.pose.player.visible).toBe(false);
});

test("a drag turns the city only a little, and a new run turns it back", () => {
  const { driver } = setup();
  driver.turnTo(9);
  expect(driver.pose.turn).toBe(1.15);
  driver.turnTo(-9);
  expect(driver.pose.turn).toBe(0.2);
  driver.reset(LOWERED);
  expect(driver.pose.turn).toBe(0.72);
});

test("idle time goes on over a restart and stands still with reduced motion", () => {
  const { driver } = setup();
  driver.tick(0.1);
  driver.reset(LOWERED);
  driver.tick(0.1);
  expect(driver.pose.time).toBeCloseTo(0.2);

  const calm = setup({ calm: true }).driver;
  calm.tick(0.1);
  expect(calm.pose.time).toBe(0);
});

const COPYCAT = { ...LOWERED, knownHost: "real", impostor: true } as const;

test("the caught impostor stays a moment, then the real tower comes up", async () => {
  for (const calm of [false, true]) {
    const { driver } = setup({ calm });
    const { pose } = driver;
    driver.reset(COPYCAT);
    expect(pose).toMatchObject({ impostor: true, reveal: 0, saved: 1 });

    const revealed = vi.fn();
    void driver.play({ type: "reveal-impostor" }).then(revealed);
    await finish(driver, 1.5);
    expect(pose).toMatchObject({ impostor: true, reveal: 1, lean: 0.04 });
    expect(revealed).not.toHaveBeenCalled();
    await finish(driver, 2);
    expect(revealed).toHaveBeenCalled();

    void driver.play({ type: "restore-tower" });
    await finish(driver, 3);
    expect(pose).toMatchObject({ impostor: false, reveal: 0, lean: 0, sunk: 0 });
  }
});

test("the towers change places only under the sea", async () => {
  const { driver } = setup();
  driver.reset(COPYCAT);
  void driver.play({ type: "restore-tower" });
  let lastSunk = 0;
  while (driver.pose.impostor) {
    driver.tick(0.1);
    lastSunk = driver.pose.sunk;
    await settle();
  }
  expect(lastSunk).toBe(1);
});

test("a forgotten badge shrinks away, and a new one can be saved", async () => {
  const { driver } = setup();
  const { pose } = driver;
  driver.reset(COPYCAT);
  void driver.play({ type: "forget-badge" });
  driver.tick(0.1);
  expect(pose.savedSize).toBeLessThan(1);
  await finish(driver, 1);
  expect(pose).toMatchObject({ saved: null, savedSize: 1 });

  void driver.play({ type: "badge", show: true, from: "real" });
  await finish(driver, 1);
  void driver.play({ type: "save-badge" });
  await finish(driver, 2);
  expect(pose.saved).toBe(1);
});

test("a fake badge never reaches the laptop", async () => {
  const { driver } = setup();
  void driver.play({ type: "badge", show: true, from: "fake" });
  await finish(driver, 1);
  await driver.play({ type: "save-badge" });
  await driver.play({ type: "forget-badge" });
  expect(driver.pose).toMatchObject({ saved: null, badge: { size: 1 } });
});

const WITH_KEYS = { ...LOWERED, knownHost: "real", hasKeyPair: true } as const;

test("the key appears first, then the padlock", async () => {
  const { driver } = setup();
  const { pose } = driver;
  void driver.play({ type: "make-keys" });
  await finish(driver, 0.5);
  expect(pose).toMatchObject({ keySize: 1, padlockSize: 0 });
  await finish(driver, 1);
  expect(pose).toMatchObject({ keySize: 1, padlockSize: 1, padlock: 0 });
});

test("the padlock crosses and stays by the door, also after a reconnect", async () => {
  const { driver } = setup();
  const { pose } = driver;
  driver.reset(WITH_KEYS);
  expect(pose).toMatchObject({ keySize: 1, padlockSize: 1, padlock: 0 });
  void driver.play({ type: "send-padlock" });
  await finish(driver, 2);
  expect(pose).toMatchObject({ keySize: 1, padlock: 1 });

  driver.reset({ ...WITH_KEYS, padlockOnTower: true });
  expect(pose).toMatchObject({ keySize: 1, padlock: 1 });
});

test("only a signed note crosses, and the key stays on its island", async () => {
  for (const calm of [false, true]) {
    const { driver } = setup({ calm });
    const { pose } = driver;
    driver.reset({ ...WITH_KEYS, padlockOnTower: true });
    const done = vi.fn();
    void driver.play({ type: "sign-note" }).then(done);
    expect(pose.note).toEqual({ size: 1, signed: false, flight: 0 });

    let furthest = 0;
    for (let step = 0; step < 60; step++) {
      await finish(driver, 0.1);
      if (pose.note.flight > 0) expect(pose.note.signed).toBe(true);
      furthest = Math.max(furthest, pose.note.flight);
      const { x, z } = keyAt(pose.keyDip);
      expect({ x, z }).toEqual({ x: KEY.x, z: KEY.z });
      expect(pose.keySize).toBe(1);
    }
    expect(furthest).toBe(1);
    expect(done).toHaveBeenCalled();
    expect(pose).toMatchObject({ padlock: 1, shackle: 1, note: { size: 0 } });
  }
});

const FORWARD = { ...RAISED, tunnelSealed: true, forward: { host: "archive.internal", port: 80 } };

test("door 8080 opens and closes, and stays open after a reconnect", async () => {
  const { driver } = setup();
  void driver.play({ type: "forward", open: true });
  await finish(driver, 1);
  expect(driver.pose.forward).toBe(1);
  void driver.play({ type: "forward", open: false });
  await finish(driver, 1);
  expect(driver.pose.forward).toBe(0);
  driver.reset(FORWARD);
  expect(driver.pose.forward).toBe(1);
});

test.each([
  ["archive", true],
  ["archive", false],
  ["tower", true],
] as const)("a parcel to the %s, with a page back: %s", async (to, page) => {
  for (const calm of [false, true]) {
    const { driver } = setup({ calm });
    const { pose } = driver;
    driver.reset(FORWARD);
    const done = vi.fn();
    void driver.play({ type: "parcel", to, page }).then(done);

    let furthest = 0;
    for (let step = 0; step < 110; step++) {
      await finish(driver, 0.1);
      furthest = Math.max(furthest, pose.parcel.flight);
      // The page is only there after the parcel reached the end.
      if (pose.parcel.page) expect(furthest).toBe(1);
    }
    expect(furthest).toBe(1);
    expect(done).toHaveBeenCalled();
    expect(pose).toMatchObject({
      door: 0,
      parcel: { size: 0, page, to, flight: page ? 0 : 1 },
    });
  }
});

test("only the way to the archive goes past the tower", () => {
  expect(parcelAt("archive", 0)).toEqual(parcelAt("tower", 0));
  expect(parcelAt("tower", 1).z).toBe(0);
  expect(parcelAt("archive", 1).z).toBeLessThan(-6);
});
