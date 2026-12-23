import { expect, test, vi } from "vitest";
import { act, play, start } from "./game";
import type { GameState, InputMode, Level } from "./types";

const fake = vi.hoisted(() => ({
  id: 1 as const,
  start: vi.fn<Level["start"]>(),
  play: vi.fn<Level["play"]>((state) => ({
    state: { ...state, step: "next" },
    beats: [{ kind: "why", text: "from the level" }],
  })),
  act: vi.fn<NonNullable<Level["act"]>>((state) => ({
    state: { ...state, step: "next" },
    beats: [{ kind: "why", text: "from the level" }],
  })),
}));
vi.mock("./levels", () => ({ levels: [fake] }));

const inMode = (mode: InputMode): GameState => ({
  level: 1,
  step: "first",
  mode,
  world: {
    knownHost: "none",
    impostor: false,
    bridgeUp: false,
    tunnelSealed: false,
    hasKeyPair: false,
    padlockOnTower: false,
    forward: null,
  },
  outcome: "playing",
});
const fromLevel = { kind: "why", text: "from the level" };

test("start opens the level from the list", () => {
  const turn = { state: inMode("command"), beats: [] };
  fake.start.mockReturnValueOnce(turn);
  expect(start(1)).toBe(turn);
  expect(() => start(2)).toThrow("Level 2 is not registered");
});

test("a helper command is echoed, answered and keeps the state", () => {
  fake.play.mockClear();
  const state = inMode("command");
  const turn = play(state, "  pwd ");
  expect(turn.state).toBe(state);
  expect(turn.beats).toEqual([
    { kind: "line", text: "pwd", tone: "input" },
    { kind: "line", text: "/home/player" },
  ]);
  expect(fake.play).not.toHaveBeenCalled();
});

test("clear also removes its own echo", () => {
  expect(play(inMode("command"), "clear").beats.at(-1)).toEqual({ kind: "clear" });
});

test("any other command is echoed and goes to the level", () => {
  const turn = play(inMode("command"), " ssh tower ");
  expect(fake.play).toHaveBeenLastCalledWith(inMode("command"), "ssh tower");
  expect(turn.state.step).toBe("next");
  expect(turn.beats).toEqual([
    { kind: "line", text: "ssh tower", tone: "input" },
    fromLevel,
  ]);
});

test("a yes or no answer is echoed but is never a helper command", () => {
  expect(play(inMode("yesno"), "help").beats).toEqual([
    { kind: "line", text: "help", tone: "input" },
    fromLevel,
  ]);
});

test.each(["hunter2", "help"])("the password %s goes to the level without an echo", (text) => {
  expect(play(inMode("password"), text).beats).toEqual([fromLevel]);
  expect(fake.play).toHaveBeenLastCalledWith(inMode("password"), text);
});

test("nothing happens after the level has ended", () => {
  const state: GameState = { ...inMode("command"), outcome: "won" };
  expect(play(state, "help")).toEqual({ state, beats: [] });
});

test("a button goes to the level without an echo", () => {
  const turn = act(inMode("password"), "ask-admin");
  expect(fake.act).toHaveBeenLastCalledWith(inMode("password"), "ask-admin");
  expect(turn).toEqual({ state: { ...inMode("password"), step: "next" }, beats: [fromLevel] });
});

test("a button does nothing after the level has ended", () => {
  const state: GameState = { ...inMode("command"), outcome: "lost" };
  expect(act(state, "ask-admin")).toEqual({ state, beats: [] });
});
