import { line, scene, why } from "../beats";
import { HOST, LAPTOP_USER, PASSWORD, USER } from "../facts";
import { REAL_TOOLS } from "../parse";
import type { Beat, Brief, GameState, Level, Turn } from "../types";
import {
  CONNECT,
  connectChips,
  enter,
  letter,
  passwordPrompt,
  refuse,
  withPassword,
  wrongPassword,
} from "./shared";

const KEY_FILE = `/home/${LAPTOP_USER}/.ssh/id_ed25519`;
/** The other types in the OpenSSH 10.6 usage message. */
const OTHER_TYPES = ["rsa", "ecdsa", "ecdsa-sk", "ed25519-sk", "mldsa44-ed25519"];

const brief = (
  task: string,
  text: string,
  rest: Partial<Brief> = {},
): Beat => ({
  kind: "brief",
  brief: { task, why: text, facts: letter, chips: [], ...rest },
});

/** Says what is wrong with a key command, or returns null for a good one. */
function keygenMistake(input: string): Beat[] | null {
  const [name, ...words] = input.split(/\s+/);
  if (name !== "ssh-keygen") {
    return [
      line(
        REAL_TOOLS.includes(name)
          ? `${name} is a real command, but you need a key first.`
          : `${name}: command not found`,
        "bad",
      ),
      why("For this step, start with `ssh-keygen`."),
    ];
  }
  if (!words.length) return null;

  if (words[0].startsWith("-t")) {
    // Like OpenSSH, allow -ted25519 and capital letters.
    const type = words.shift()!.slice(2) || words.shift();
    if (type?.toLowerCase() !== "ed25519") {
      return [
        line(
          !type
            ? "option requires an argument -- t"
            : OTHER_TYPES.includes(type.toLowerCase())
              ? `${type} works too, but this level uses ed25519.`
              : `unknown key type ${type}`,
          "bad",
        ),
        why("After `-t`, write `ed25519`. Its keys are short and strong."),
      ];
    }
    if (!words.length) return null;
  }
  return [
    line(
      words[0].startsWith("-")
        ? "You don’t need that option for this step."
        : "Too many arguments.",
      "bad",
    ),
    why("Try `ssh-keygen -t ed25519`."),
  ];
}

function makeKeys(state: GameState, input: string): Turn {
  const mistake = keygenMistake(input);
  if (mistake) return { state, beats: mistake };
  return {
    state: {
      ...state,
      step: "copy",
      world: { ...state.world, hasKeyPair: true },
    },
    beats: [
      line("Generating public/private ed25519 key pair."),
      scene({ type: "make-keys" }),
      line(`Your identification has been saved in ${KEY_FILE}`, "good"),
      line(`Your public key has been saved in ${KEY_FILE}.pub`, "good"),
      brief(
        "Put the padlock on the tower",
        "The **key** is private and never leaves your laptop. The **padlock** is public, so any server can have it. `ssh-copy-id` delivers it.",
        {
          chips: ["ssh-copy-id", "@", HOST, USER].map((text) => ({ text })),
          answer: `ssh-copy-id ${USER}@${HOST}`,
        },
      ),
      line(
        "(The real command also offers a passphrase to protect the key. Say yes to that.)",
      ),
    ],
  };
}

function copyPadlock(state: GameState, input: string): Turn {
  const refused = refuse(state, input, "ssh-copy-id");
  if (refused) return refused;
  return {
    state: {
      ...state,
      step: "password",
      mode: "password",
      world: { ...state.world, bridgeUp: true, tunnelSealed: true },
    },
    beats: [
      scene({ type: "bridge", up: true }),
      scene({ type: "tunnel", sealed: true }),
      brief(
        "One last password",
        "The tower still has to be sure it’s you before it accepts your padlock.",
        { facts: withPassword, chips: [{ text: PASSWORD, replace: true }] },
      ),
    ],
  };
}

function hangPadlock(state: GameState, input: string): Turn {
  if (input !== PASSWORD) return wrongPassword(state);
  return {
    state: {
      ...state,
      step: "connect",
      mode: "command",
      world: {
        ...state.world,
        bridgeUp: false,
        tunnelSealed: false,
        padlockOnTower: true,
      },
    },
    beats: [
      passwordPrompt,
      scene({ type: "say", who: "guard", text: "I’ll hang it by the door." }),
      scene({ type: "send-padlock" }),
      line("Number of key(s) added: 1", "good"),
      scene({ type: "say", who: "guard", text: null }),
      scene({ type: "tunnel", sealed: false }),
      scene({ type: "bridge", up: false }),
      brief(
        "Now walk in without a password",
        "Your padlock is in a file on the server called **authorized_keys**. Connect the normal way and watch your key.",
        { chips: connectChips, answer: CONNECT },
      ),
    ],
  };
}

function connect(state: GameState, input: string): Turn {
  const refused = refuse(state, input, "ssh");
  if (refused) return refused;
  return {
    state: {
      ...state,
      step: "done",
      outcome: "won",
      world: { ...state.world, bridgeUp: true, tunnelSealed: true },
    },
    beats: [
      scene({ type: "bridge", up: true }),
      scene({ type: "tunnel", sealed: true }),
      brief(
        "Your key signs a note",
        "The note works for this connection only. The padlock can **check** the signature but can’t make one. Notice that the key itself stays home.",
      ),
      scene({ type: "sign-note" }),
      line("Authenticated using your key. No password needed.", "good"),
      ...enter(letter),
    ],
  };
}

export const keys: Level = {
  id: 3,
  start: () => ({
    state: {
      level: 3,
      step: "make-keys",
      mode: "command",
      world: {
        knownHost: "real",
        impostor: false,
        bridgeUp: false,
        tunnelSealed: false,
        hasKeyPair: false,
        padlockOnTower: false,
        forward: null,
      },
      outcome: "playing",
    },
    beats: [
      brief(
        "Make a lock and a key",
        "Passwords can be guessed or stolen. A **key pair** is safer. `ssh-keygen` makes one, `-t` picks the type, and `ed25519` is the modern type.",
        {
          facts: [],
          chips: ["-t", "ssh-keygen", "ed25519"].map((text) => ({ text })),
          answer: "ssh-keygen -t ed25519",
        },
      ),
    ],
  }),
  play(state, input) {
    switch (state.step) {
      case "make-keys":
        return makeKeys(state, input);
      case "copy":
        return copyPadlock(state, input);
      case "password":
        return hangPadlock(state, input);
      case "connect":
        return connect(state, input);
      default:
        throw new Error(`Level 3 has no step called ${state.step}`);
    }
  },
};
