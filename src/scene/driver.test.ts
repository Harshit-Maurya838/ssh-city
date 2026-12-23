import { expect, test, vi } from "vitest";
import { createDriver } from "./driver";

const LOWERED = { bridgeUp: false, tunnelSealed: false };
const RAISED = { bridgeUp: true, tunnelSealed: false };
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
