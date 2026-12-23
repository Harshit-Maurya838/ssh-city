import { afterEach, beforeEach, expect, test, vi } from "vitest";

/** Loads the module as a new page would. */
async function openPage() {
  vi.resetModules();
  return import("./progress");
}

function fakeStorage(saved?: string) {
  const data = new Map(saved === undefined ? [] : [["ssh-city", saved]]);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
  return data;
}

beforeEach(() => vi.stubGlobal("window", {}));
afterEach(() => vi.unstubAllGlobals());

test("finished levels are still there on the next visit", async () => {
  fakeStorage();
  const first = await openPage();
  first.finishLevel(2);
  first.finishLevel(2);
  const { useProgress } = await openPage();
  expect(useProgress.getState().done).toEqual([2]);
  // The server renders this one, so hydration must start from it.
  expect(useProgress.getInitialState().done).toEqual([]);
});

test("a level finished in another tab is kept", async () => {
  const data = fakeStorage();
  const { finishLevel } = await openPage();
  data.set("ssh-city", "[1]");
  finishLevel(2);
  expect(JSON.parse(data.get("ssh-city")!)).toEqual([1, 2]);
});

test.each(["not json", "null", "7", "{}", '[9,"1"]'])(
  "broken storage %s counts as nothing finished",
  async (saved) => {
    fakeStorage(saved);
    const { useProgress } = await openPage();
    expect(useProgress.getState().done).toEqual([]);
  },
);

test("progress works for this visit when storage is blocked", async () => {
  vi.stubGlobal("localStorage", {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  });
  const { finishLevel, useProgress } = await openPage();
  finishLevel(1);
  expect(useProgress.getState().done).toEqual([1]);
});
