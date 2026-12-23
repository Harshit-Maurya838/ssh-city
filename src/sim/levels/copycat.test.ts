import { expect, test } from "vitest";
import { FAKE_FINGERPRINT, HOST, PASSWORD, REAL_FINGERPRINT } from "../facts";
import { act, play, start } from "../game";
import type { Beat, GameState } from "../types";

const LINE = `ssh asha@${HOST}`;
const FORGET = `ssh-keygen -R ${HOST}`;
/** Stands for the "Ask the admin" button. */
const ASK = Symbol("ask");
type Input = string | typeof ASK;

const answer = (state: GameState, input: Input) =>
  input === ASK ? act(state, "ask-admin") : play(state, input);

/** Plays a whole run. `last` holds only the beats of the last input. */
function run(...inputs: Input[]) {
  let { state, beats } = start(2);
  let last = beats;
  for (const input of inputs) {
    const turn = answer(state, input);
    state = turn.state;
    last = turn.beats;
    beats = [...beats, ...last];
  }
  return { state, beats, last };
}

const lines = (beats: Beat[]) =>
  beats.flatMap((beat) => (beat.kind === "line" ? [beat.text] : []));
const scenes = (beats: Beat[]) =>
  beats.flatMap((beat) => (beat.kind === "scene" ? [beat.event.type] : []));
const lastBrief = (beats: Beat[]) =>
  beats.flatMap((beat) => (beat.kind === "brief" ? [beat.brief] : [])).at(-1);

const won = {
  outcome: "won",
  world: { knownHost: "real", impostor: false, bridgeUp: true, tunnelSealed: true },
};

test("the level starts with the real badge saved and an impostor", () => {
  const { state, beats } = run();
  expect(state).toMatchObject({
    step: "connect",
    mode: "command",
    world: { knownHost: "real", impostor: true },
  });
  expect(lastBrief(beats)?.task).toBe("Visit the tower again");
});

test("connecting warns about the changed badge and refuses", () => {
  const { state, last } = run(LINE);
  expect(lines(last)).toEqual([
    LINE,
    "WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!",
    "IT IS POSSIBLE THAT SOMEONE IS DOING SOMETHING NASTY!",
    "The fingerprint for the ED25519 key sent by the remote host is",
    `${FAKE_FINGERPRINT}.`,
    "Please contact your system administrator.",
    "Host key verification failed.",
  ]);
  expect(state).toMatchObject({ step: "connect", mode: "command" });
  expect(lastBrief(last)?.chips).toEqual([
    { text: "Ask the admin", action: "ask-admin" },
    { text: FORGET, replace: true },
  ]);
});

test("path 1: ask at once, then connect without a warning", () => {
  const asked = run(LINE, ASK);
  expect(asked.state.world).toMatchObject({
    knownHost: "real",
    impostor: false,
    bridgeUp: false,
  });
  expect(lines(asked.last)[0]).toBe("You called the admin.");
  expect(scenes(asked.last)).toEqual([
    "reveal-impostor",
    "badge",
    "bridge",
    "restore-tower",
  ]);
  expect(lastBrief(asked.last)?.task).toBe("Now visit the real tower");

  const visit = run(LINE, ASK, LINE);
  expect(lines(visit.last)).toEqual([LINE]);
  expect(visit.state.mode).toBe("password");
  expect(run(LINE, ASK, LINE, PASSWORD).state).toMatchObject(won);
});

test("path 2: forget the badge, say yes and lose with any password", () => {
  const forgot = run(LINE, FORGET);
  expect(lines(forgot.last)).toEqual([
    FORGET,
    `# Host ${HOST} found: line 1`,
    "/home/player/.ssh/known_hosts updated.",
  ]);
  expect(forgot.state.world.knownHost).toBe("none");

  const again = run(LINE, FORGET, LINE);
  expect(lines(again.last)).toContain(
    `ED25519 key fingerprint is ${FAKE_FINGERPRINT}.`,
  );
  expect(again.state.mode).toBe("yesno");
  // The bridge is still up from the first try.
  expect(scenes(again.last)).not.toContain("bridge");

  expect(run(LINE, FORGET, LINE, "yes").state).toMatchObject({
    mode: "password",
    world: { knownHost: "fake", tunnelSealed: true },
  });
  for (const password of [PASSWORD, "hunter2"]) {
    const { state, beats, last } = run(LINE, FORGET, LINE, "yes", password);
    expect(state.outcome).toBe("lost");
    expect(scenes(last)).toEqual(["reveal-impostor", "say", "say"]);
    expect(JSON.stringify([state, lines(beats)])).not.toContain(password);
  }
});

test("path 3: forget the badge and ask at the password prompt", () => {
  const { state, last } = run(LINE, FORGET, LINE, "yes", ASK);
  expect(state).toMatchObject({
    step: "connect",
    mode: "command",
    outcome: "playing",
    world: {
      knownHost: "none",
      impostor: false,
      bridgeUp: false,
      tunnelSealed: false,
    },
  });
  expect(lines(last).slice(0, 3)).toEqual([
    "^C",
    "You stopped just in time.",
    "You called the admin.",
  ]);
  // The fake badge was saved, so it is removed before the real visit.
  expect(lines(last)).toContain(FORGET);
  expect(scenes(last)).toEqual([
    "reveal-impostor",
    "badge",
    "tunnel",
    "bridge",
    "restore-tower",
    "forget-badge",
  ]);
  expect(
    run(LINE, FORGET, LINE, "yes", ASK, LINE, "yes", PASSWORD).state,
  ).toMatchObject(won);
});

test("path 4: forget the badge, ask, then accept the real one", () => {
  const visit = run(LINE, FORGET, ASK, LINE);
  expect(visit.state.mode).toBe("yesno");
  expect(lines(visit.last)).toContain(
    `ED25519 key fingerprint is ${REAL_FINGERPRINT}.`,
  );
  expect(lastBrief(visit.last)?.facts.at(-1)).toEqual({
    label: "Fingerprint from the admin",
    value: REAL_FINGERPRINT,
    hot: true,
  });

  const accepted = run(LINE, FORGET, ASK, LINE, "yes");
  expect(scenes(accepted.last)).toEqual(["save-badge", "tunnel", "badge"]);
  expect(run(LINE, FORGET, ASK, LINE, "yes", PASSWORD).state).toMatchObject(won);
});

test.each<[string, Input[]]>([
  ["before connecting", []],
  ["at the yes or no question", [LINE, FORGET, LINE]],
  ["after saying no", [LINE, FORGET, LINE, "no"]],
])("asking %s also brings the real tower back", (_, inputs) => {
  expect(run(...inputs, ASK).state).toMatchObject({
    step: "connect",
    mode: "command",
    world: { impostor: false, bridgeUp: false },
  });
});

test("asking again or after losing changes nothing", () => {
  for (const { state } of [
    run(LINE, ASK),
    run(LINE, FORGET, LINE, "yes", "hunter2"),
  ]) {
    expect(act(state, "ask-admin")).toEqual({ state, beats: [] });
  }
});

test("saying no to the real tower leads back to a new try", () => {
  const { state, last } = run(LINE, FORGET, ASK, LINE, "no");
  expect(state).toMatchObject({ step: "connect", world: { knownHost: "none" } });
  expect(lastBrief(last)?.task).toBe("Now visit the real tower");
});

test.each([
  ["ssh-keygen -R", "usage: ssh-keygen -R hostname"],
  [`${FORGET} extra`, "usage: ssh-keygen -R hostname"],
  ["ssh-keygen -R tower", "Host tower not found in /home/player/.ssh/known_hosts"],
])("%s forgets nothing", (input, output) => {
  const { state, last } = run(input);
  expect(state).toEqual(start(2).state);
  expect(lines(last)).toEqual([input, output]);
});

test("a forgotten badge can't be forgotten twice", () => {
  expect(lines(run(FORGET, FORGET).last)).toEqual([
    FORGET,
    `Host ${HOST} not found in /home/player/.ssh/known_hosts`,
  ]);
});

test("a wrong username still gets the warning, and later a refusal", () => {
  const wrongUser = `ssh bob@${HOST}`;
  expect(lines(run(wrongUser).last)).toContain("Host key verification failed.");
  expect(lines(run(LINE, ASK, wrongUser).last)).toEqual([
    wrongUser,
    `bob@${HOST}: Permission denied (publickey,password).`,
  ]);
});

test("an empty line at the copycat's password prompt gives nothing away", () => {
  const { state } = run(LINE, FORGET, LINE, "yes", "");
  expect(state).toMatchObject({ outcome: "playing", mode: "password" });
});

test("the real tower still refuses a wrong password", () => {
  const { state, last } = run(LINE, ASK, LINE, "hunter2");
  expect(state).toMatchObject({ outcome: "playing", mode: "password" });
  expect(lines(last)).toContain("Permission denied, please try again.");
});
