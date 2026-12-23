import { expect, test } from "vitest";
import { HOST, PASSWORD } from "../facts";
import { play, start } from "../game";
import type { Beat } from "../types";

const KEYGEN = "ssh-keygen -t ed25519";
const COPY = `ssh-copy-id asha@${HOST}`;
const LINE = `ssh asha@${HOST}`;

/** Plays a whole run. `last` holds only the beats of the last input. */
function run(...inputs: string[]) {
  let { state, beats } = start(3);
  let last = beats;
  for (const input of inputs) {
    const turn = play(state, input);
    state = turn.state;
    last = turn.beats;
    beats = [...beats, ...last];
  }
  return { state, beats, last };
}

/** One short row per beat, so a test shows the order at a glance. */
const outline = (beats: Beat[]) =>
  beats.map((beat) => {
    switch (beat.kind) {
      case "line":
        return beat.text;
      case "brief":
        return `brief: ${beat.brief.task}`;
      case "scene":
        return Object.values(beat.event).join(" ").trim();
      default:
        return beat.kind;
    }
  });

test("a perfect run wins in four lines", () => {
  const { state, beats } = run(KEYGEN, COPY, PASSWORD, LINE);
  expect(outline(beats)).toEqual([
    "brief: Make a lock and a key",
    KEYGEN,
    "Generating public/private ed25519 key pair.",
    "make-keys",
    "Your identification has been saved in /home/player/.ssh/id_ed25519",
    "Your public key has been saved in /home/player/.ssh/id_ed25519.pub",
    "brief: Put the padlock on the tower",
    "(The real command also offers a passphrase to protect the key. Say yes to that.)",
    COPY,
    "bridge true",
    "tunnel true",
    "brief: One last password",
    `asha@${HOST}'s password:`,
    "say guard I’ll hang it by the door.",
    "send-padlock",
    "Number of key(s) added: 1",
    "say guard",
    "tunnel false",
    "bridge false",
    "brief: Now walk in without a password",
    LINE,
    "bridge true",
    "tunnel true",
    "brief: Your key signs a note",
    "sign-note",
    "Authenticated using your key. No password needed.",
    `Welcome to ${HOST}!`,
    "brief: You’re in",
    "enter-tower",
  ]);
  expect(state).toMatchObject({
    step: "done",
    mode: "command",
    outcome: "won",
    world: {
      knownHost: "real",
      bridgeUp: true,
      tunnelSealed: true,
      hasKeyPair: true,
      padlockOnTower: true,
    },
  });
});

test.each(["ssh-keygen", "ssh-keygen -ted25519", "ssh-keygen  -t ED25519"])(
  "%s makes a key pair",
  (input) => {
    const { state } = run(input);
    expect(state).toMatchObject({ step: "copy", world: { hasKeyPair: true } });
  },
);

test.each([
  ["ssh-keygen -t rsa", "rsa works too, but this level uses ed25519.", "After `-t`"],
  ["ssh-keygen -t ecdsa", "ecdsa works too, but this level uses ed25519.", "After `-t`"],
  ["ssh-keygen -t", "option requires an argument -- t", "After `-t`"],
  ["ssh-keygen -t banana", "unknown key type banana", "After `-t`"],
  ["ssh-keygen ed25519", "Too many arguments.", "Try `ssh-keygen"],
  ["ssh-keygen -t ed25519 now", "Too many arguments.", "Try `ssh-keygen"],
  [`ssh-keygen -R ${HOST}`, "You don’t need that option for this step.", "Try `ssh-keygen"],
  ["hello", "hello: command not found", "start with `ssh-keygen`"],
  [COPY, "ssh-copy-id is a real command, but you need a key first.", "start with"],
  [LINE, "ssh is a real command, but you need a key first.", "start with"],
])("%s is refused and explained before a key exists", (input, error, reason) => {
  const { state, last } = run(input);
  expect(state).toEqual(start(3).state);
  expect(last).toEqual([
    { kind: "line", text: input, tone: "input" },
    { kind: "line", text: error, tone: "bad" },
    { kind: "why", text: expect.stringContaining(reason) },
  ]);
});

test.each([
  ["ssh-copy-id", "usage: ssh-copy-id [user@]host"],
  ["ssh-copy-id asha", "/usr/bin/ssh-copy-id: ERROR: ssh: Could not resolve hostname asha: Name or service not known"],
  [`ssh-copy-id -p 80 asha@${HOST}`, "kex_exchange_identification: Connection closed by remote host"],
  [LINE, "ssh is a real command, but it isn’t what this step needs."],
])("%s does not send the padlock", (input, error) => {
  const { state, last } = run(KEYGEN, input);
  expect(state).toEqual(run(KEYGEN).state);
  expect(outline(last)).toEqual([input, error, "why"]);
});

test.each([
  ["ssh-copy-id", [KEYGEN]],
  ["ssh", [KEYGEN, COPY, PASSWORD]],
])("%s with the wrong user is refused and the bridge goes down", (tool, before) => {
  const input = `${tool} bob@${HOST}`;
  const { state, last } = run(...before, input);
  expect(state).toEqual(run(...before).state);
  expect(outline(last)).toEqual([
    input,
    "bridge true",
    "say guard I don’t know bob.",
    `bob@${HOST}: Permission denied (publickey,password).`,
    "why",
    "say guard",
    "bridge false",
  ]);
});

test("ssh-copy-id asks for the password until it is right", () => {
  const asked = run(KEYGEN, COPY);
  expect(asked.state).toMatchObject({ step: "password", mode: "password" });

  const wrong = run(KEYGEN, COPY, "hunter2");
  expect(wrong.state).toEqual(asked.state);
  expect(outline(wrong.last)).toEqual([
    `asha@${HOST}'s password:`,
    "Permission denied, please try again.",
    "why",
  ]);
  expect(JSON.stringify(wrong)).not.toContain("hunter2");

  const right = run(KEYGEN, COPY, "hunter2", PASSWORD);
  expect(right.state).toEqual(run(KEYGEN, COPY, PASSWORD).state);
  expect(JSON.stringify(right.last)).not.toContain(PASSWORD);
});

test("the login after that never asks for a password", () => {
  const before = run(KEYGEN, COPY, PASSWORD);
  const { state, last } = run(KEYGEN, COPY, PASSWORD, LINE);
  expect(before.state.mode).toBe("command");
  expect(state.mode).toBe("command");
  expect(outline(last)).not.toContain(`asha@${HOST}'s password:`);
  expect(JSON.stringify(last)).not.toContain(PASSWORD);
});

test("no beat ever moves the private key", () => {
  const steal = `scp ~/.ssh/id_ed25519 asha@${HOST}:`;
  const { state, beats } = run(
    LINE,
    KEYGEN,
    steal,
    `ssh-copy-id bob@${HOST}`,
    `ssh-copy-id -i ~/.ssh/id_ed25519 asha@${HOST}`,
    "wrong",
    PASSWORD,
    steal,
    `ssh bob@${HOST}`,
    `ssh -i ~/.ssh/id_ed25519 asha@${HOST}`,
  );
  expect(state.outcome).toBe("won");

  // Only the padlock and the signed note cross. A new event must be judged here.
  const events = beats.flatMap((beat) => (beat.kind === "scene" ? [beat.event.type] : []));
  expect(new Set(events)).toEqual(
    new Set(["bridge", "tunnel", "say", "make-keys", "send-padlock", "sign-note", "enter-tower"]),
  );
  expect(events.filter((type) => /padlock|note/.test(type))).toEqual(["send-padlock", "sign-note"]);

  // Apart from what the player typed, the file is named only where it is saved.
  const named = beats.flatMap((beat) =>
    beat.kind === "line" && beat.tone !== "input" && /id_ed25519(?!\.pub)/.test(beat.text)
      ? [beat.text]
      : [],
  );
  expect(named).toEqual(["Your identification has been saved in /home/player/.ssh/id_ed25519"]);
  expect(outline(beats).filter((row) => row.startsWith("Stopped by the game"))).toHaveLength(2);
});
