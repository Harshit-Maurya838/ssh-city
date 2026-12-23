import { beforeEach, expect, test, vi } from "vitest";
import { HOST, PASSWORD } from "@/sim/facts";
import type { LevelId, SceneEvent } from "@/sim/types";
import { setSceneDriver, useGame } from "./game-store";
import { useProgress } from "./progress";

const LINE = `ssh asha@${HOST}`;
const store = useGame.getState;
const texts = () => store().lines.map((line) => line.text);

/** Holds every scene event until the test finishes it. */
function fakeDriver() {
  const waiting: { event: SceneEvent; finish: () => void }[] = [];
  const reset = vi.fn();
  setSceneDriver({
    play: (event) => new Promise((finish) => waiting.push({ event, finish })),
    reset,
  });
  return {
    waiting,
    reset,
    async finishNext() {
      waiting.shift()!.finish();
      await new Promise((resolve) => setTimeout(resolve));
    },
  };
}

beforeEach(async () => {
  setSceneDriver(null);
  await store().open(1);
});

test("without a driver the level can be won, and it counts as finished", async () => {
  await store().send(LINE);
  await store().send("yes");
  expect(useProgress.getState().done).toEqual([]);
  await store().send(PASSWORD);
  expect(store()).toMatchObject({ busy: false, game: { outcome: "won" } });
  expect(store().brief?.task).toBe("You’re in");
  expect(useProgress.getState().done).toEqual([1]);
});

test("beats play in order and each scene is awaited", async () => {
  const { waiting, finishNext } = fakeDriver();
  const sent = store().send(LINE);

  expect(store().brief).toMatchObject({
    task: "Cross to the tower",
    why: expect.stringContaining("door 22"),
  });
  for (const type of ["bridge", "say", "badge", "say"]) {
    expect(waiting.map(({ event }) => event.type)).toEqual([type]);
    expect(texts()).toEqual([LINE]);
    await finishNext();
  }

  await sent;
  expect(waiting).toEqual([]);
  expect(texts()).toHaveLength(5);
  expect(store().brief?.task).toBe("Is this the real tower?");
});

test("input is refused while busy, and the new state comes last", async () => {
  const { waiting, finishNext } = fakeDriver();
  const sent = store().send(LINE);
  expect(store()).toMatchObject({ busy: true, game: { mode: "command" } });

  await store().send("whoami");
  expect(texts()).toEqual([LINE]);

  while (waiting.length) await finishNext();
  await sent;
  expect(store()).toMatchObject({ busy: false, game: { mode: "yesno" } });
});

test("a restart cancels the beats still waiting", async () => {
  const { waiting, finishNext } = fakeDriver();
  const old = store().send(LINE);
  await store().open(1);
  expect(store()).toMatchObject({ busy: false, lines: [], game: { step: "connect" } });

  // The new run is busy too, so the old one must not unlock it.
  const current = store().send(LINE);
  await finishNext();
  await old;
  expect(waiting).toHaveLength(1);
  expect(store()).toMatchObject({ busy: true, game: { step: "connect" } });
  expect(texts()).toEqual([LINE]);

  while (waiting.length) await finishNext();
  await current;
  expect(store()).toMatchObject({ busy: false, game: { step: "check-badge" } });
});

test("the city gets the current world when it connects and on every restart", async () => {
  await store().send(LINE);
  const { reset } = fakeDriver();
  expect(reset).toHaveBeenLastCalledWith(
    expect.objectContaining({ bridgeUp: true }),
  );
  await store().open(1);
  expect(reset).toHaveBeenCalledTimes(2);
  expect(reset).toHaveBeenLastCalledWith(
    expect.objectContaining({ bridgeUp: false }),
  );
});

test("a scene that fails does not lock the terminal", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  setSceneDriver({
    play: () => Promise.reject(new Error("no WebGL")),
    reset: () => {},
  });
  await store().send(LINE);
  expect(store()).toMatchObject({ busy: false, game: { mode: "yesno" } });
  expect(log).toHaveBeenCalled();
  log.mockRestore();
});

test("only echoes from the shell prompt are marked as commands", async () => {
  await store().send(LINE);
  await store().send("yes");
  const echoes = store().lines.filter((line) => line.tone === "input");
  expect(echoes.map(({ text, command }) => [text, command])).toEqual([
    [LINE, true],
    ["yes", undefined],
  ]);
});

test("the player is logged in while still walking into the tower", async () => {
  await store().send(LINE);
  await store().send("yes");
  const { waiting, finishNext } = fakeDriver();
  const sent = store().send(PASSWORD);
  while (waiting[0].event.type !== "enter-tower") {
    expect(store().loggedIn).toBe(false);
    await finishNext();
  }
  expect(store()).toMatchObject({ loggedIn: true, busy: true });
  await finishNext();
  await sent;
  await store().open(1);
  expect(store().loggedIn).toBe(false);
});

test("clear empties the terminal", async () => {
  await store().send("pwd");
  expect(texts()).toEqual(["pwd", "/home/player"]);
  await store().send("clear");
  expect(texts()).toEqual([]);
});

test("a level without rules leaves the current one alone", () => {
  const before = store();
  expect(() => before.open(4 as LevelId)).toThrow("Level 4 is not registered");
  expect(store()).toBe(before);
});

test("a button plays its turn, and is refused while busy", async () => {
  await store().open(2);
  await store().send(LINE);
  const { waiting, finishNext } = fakeDriver();
  const asked = store().act("ask-admin");
  const lines = texts();
  expect(lines).toContain("You called the admin.");
  await store().act("ask-admin");
  expect(texts()).toEqual(lines);

  while (waiting.length) await finishNext();
  await asked;
  expect(store()).toMatchObject({ busy: false, game: { world: { impostor: false } } });
});
