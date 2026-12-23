import { expect, test } from "vitest";
import { HOST, PASSWORD, REAL_FINGERPRINT } from "../facts";
import { play, start } from "../game";
import type { Beat, Turn } from "../types";

const LINE = `ssh asha@${HOST}`;
const after = (...inputs: string[]) =>
  inputs.reduce<Turn>((turn, input) => play(turn.state, input), start(1));

/** One short row per beat, so a test shows the order at a glance. */
const outline = (beats: Beat[]) =>
  beats.map((beat) => {
    switch (beat.kind) {
      case "line":
        return beat.text;
      case "brief":
        return `brief: ${beat.brief.task}`;
      case "scene": {
        const { type, ...rest } = beat.event;
        return [type, ...Object.values(rest)].join(" ").trim();
      }
      default:
        return beat.kind;
    }
  });

test("the level opens at connect", () => {
  const { state, beats } = start(1);
  expect(state).toMatchObject({ step: "connect", mode: "command" });
  expect(outline(beats)).toEqual(["brief: Cross to the tower"]);
});

test("a correct command shows the badge and asks about it", () => {
  const { state, beats } = after(LINE);
  expect(state).toMatchObject({
    step: "check-badge",
    mode: "yesno",
    world: { bridgeUp: true, knownHost: "none" },
  });
  expect(outline(beats)).toEqual([
    LINE,
    "why",
    "bridge true",
    "say guard Welcome. Here’s my badge.",
    "badge true real",
    "say guard",
    `The authenticity of host '${HOST}' can't be established.`,
    `ED25519 key fingerprint is ${REAL_FINGERPRINT}.`,
    "This key is not known by any other names.",
    "Are you sure you want to continue connecting (yes/no)?",
    "brief: Is this the real tower?",
  ]);
});

test.each([
  [`ssh bob@${HOST}`, "bob", "bob", "no user with that name"],
  [`ssh ${HOST}`, "player", "player", "laptop’s username, **player**"],
  [`ssh averyverylongname@${HOST}`, "averyverylongname", "you", "no user"],
])("%s is refused and the bridge goes down", (input, user, called, reason) => {
  const { state, beats } = after(input);
  expect(state).toEqual(start(1).state);
  expect(outline(beats)).toEqual([
    input,
    "bridge true",
    `say guard I don’t know ${called}.`,
    `${user}@${HOST}: Permission denied (publickey,password).`,
    "why",
    "say guard",
    "bridge false",
  ]);
  expect(beats).toContainEqual({ kind: "why", text: expect.stringContaining(reason) });
});

test.each([
  ["ssh asha", "ssh: Could not resolve hostname asha: Name or service not known"],
  [`ssh -p 2222 asha@${HOST}`, `ssh: connect to host ${HOST} port 2222: Connection refused`],
])("%s fails before the bridge moves", (input, error) => {
  const { state, beats } = after(input);
  expect(state).toEqual(start(1).state);
  expect(outline(beats)).toEqual([input, error, "why"]);
});

test.each(["yes", "YES"])("%s saves the badge and seals the tunnel", (answer) => {
  const { state, beats } = after(LINE, answer);
  expect(state).toMatchObject({
    step: "password",
    mode: "password",
    world: { knownHost: "real", bridgeUp: true, tunnelSealed: true },
  });
  expect(outline(beats)).toEqual([
    answer,
    `Warning: Permanently added '${HOST}' (ED25519) to the list of known hosts.`,
    "save-badge",
    "why",
    "tunnel true",
    "badge false real",
    "say spy I can’t see inside!",
    "brief: Prove that you’re asha",
  ]);
});

test("no goes back to connect", () => {
  const { state, beats } = after(LINE, "no");
  expect(state).toEqual(start(1).state);
  expect(outline(beats)).toEqual([
    "no",
    "Host key verification failed.",
    "badge false real",
    "bridge false",
    "brief: Cross to the tower",
  ]);
});

test.each(["maybe", ""])("the answer '%s' asks again", (answer) => {
  const { state, beats } = after(LINE, answer);
  expect(state).toEqual(after(LINE).state);
  expect(outline(beats)).toEqual([answer, "Please type 'yes' or 'no':"]);
});

test("a wrong password stays at the password step", () => {
  const { state, beats } = after(LINE, "yes", "wrong");
  expect(state).toEqual(after(LINE, "yes").state);
  expect(outline(beats)).toEqual([
    `asha@${HOST}'s password:`,
    "Permission denied, please try again.",
    "why",
  ]);
});

test("the right password enters the tower and wins", () => {
  const { state, beats } = after(LINE, "yes", PASSWORD);
  expect(state).toMatchObject({ step: "done", outcome: "won" });
  expect(outline(beats)).toEqual([
    `asha@${HOST}'s password:`,
    "say spy",
    `Welcome to ${HOST}!`,
    "brief: You’re in",
    "enter-tower",
  ]);
});

/** Plays a whole run and keeps every beat, from the first brief to the last. */
function run(...inputs: string[]) {
  let { state, beats } = start(1);
  const steps = [state.step];
  for (const input of inputs) {
    const turn = play(state, input);
    state = turn.state;
    beats = [...beats, ...turn.beats];
    steps.push(state.step);
  }
  return { state, beats, steps };
}

const wonWorld = {
  knownHost: "real",
  impostor: false,
  bridgeUp: true,
  tunnelSealed: true,
  hasKeyPair: false,
  padlockOnTower: false,
  forward: null,
};

test("a perfect run wins in three lines without an error", () => {
  const { state, beats, steps } = run(LINE, "yes", PASSWORD);
  expect(steps).toEqual(["connect", "check-badge", "password", "done"]);
  expect(state).toMatchObject({ outcome: "won", world: wonWorld });
  expect(beats.filter((beat) => beat.kind === "line" && beat.tone === "bad")).toEqual([]);
});

test("a run with every mistake can still be won", () => {
  const { state, beats, steps } = run(
    "",
    "hello",
    "ssh-keygen",
    "ssh",
    "ssh asha",
    "ssh asha@tower",
    `ssh asha @ ${HOST}`,
    `ssh -z asha@${HOST}`,
    `ssh -p abc asha@${HOST}`,
    `ssh -p 80 asha@${HOST}`,
    `ssh -p 2222 asha@${HOST}`,
    `ssh ${HOST}`,
    `ssh bob@${HOST}`,
    LINE,
    "maybe",
    "no",
    LINE,
    "yes",
    "",
    "wrong",
    PASSWORD,
  );
  expect(steps).toEqual([
    ...Array(14).fill("connect"),
    "check-badge",
    "check-badge",
    "connect",
    "check-badge",
    "password",
    "password",
    "password",
    "done",
  ]);
  expect(state).toMatchObject({ outcome: "won", world: wonWorld });
  // Two refused users, one "no" and the final visit: up four times, down three.
  const bridge = outline(beats).filter((row) => row.startsWith("bridge"));
  expect(bridge).toEqual([
    ...Array(3).fill(["bridge true", "bridge false"]).flat(),
    "bridge true",
  ]);
});

test("the demo's bold words are marked", () => {
  const { beats } = run(`ssh bob@${HOST}`, LINE, "no", LINE, "yes", PASSWORD);
  const texts = beats.flatMap((beat) =>
    beat.kind === "why" ? [beat.text] : beat.kind === "brief" ? [beat.brief.why] : [],
  );
  const bold = texts.flatMap((text) => text.match(/\*\*[^*]+\*\*/g) ?? []);
  expect([...new Set(bold)]).toEqual([
    "**server**",
    "**@**",
    "**asha**",
    "**door 22**",
    "**did**",
    "**known_hosts**",
    "**encrypted**",
    "**asha@tower**",
  ]);
});

test("saying no saves nothing, and the next try can say yes", () => {
  const refused = run(LINE, "no", "ls ~/.ssh");
  expect(refused.state).toEqual(start(1).state);
  expect(refused.beats.at(-1)).toEqual({ kind: "line", text: "(empty)" });

  const recovered = run(LINE, "no", LINE, "yes", PASSWORD);
  expect(recovered.state).toEqual(run(LINE, "yes", PASSWORD).state);
});

test("text typed at the password prompt is never echoed or kept", () => {
  const { state, beats, steps } = run(LINE, "yes", "hunter2");
  expect(steps.at(-1)).toBe("password");
  expect(JSON.stringify(beats)).not.toContain("hunter2");
  expect(JSON.stringify(state)).not.toContain("hunter2");
});

test("the real password never appears in a terminal line or a hint", () => {
  const { beats } = run(LINE, "yes", "hunter2", PASSWORD);
  const printed = beats.filter((beat) => beat.kind === "line" || beat.kind === "why");
  expect(JSON.stringify(printed)).not.toContain(PASSWORD);
});
