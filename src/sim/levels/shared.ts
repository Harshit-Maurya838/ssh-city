import { line, scene, why } from "../beats";
import { HOST, PASSWORD, USER } from "../facts";
import type { Failure } from "../parse";
import type { Beat, Brief, Fact, GameState, Turn } from "../types";

export const letter: Fact[] = [
  { label: "Username", value: USER },
  { label: "Server", value: HOST },
];
export const withPassword: Fact[] = [
  ...letter,
  { label: "Password", value: PASSWORD, hot: true },
];

export const CONNECT = `ssh ${USER}@${HOST}`;
export const connectChips = ["@", HOST, "ssh", USER].map((text) => ({ text }));

export const ADDED = `Warning: Permanently added '${HOST}' (ED25519) to the list of known hosts.`;
export const passwordPrompt = line(`${USER}@${HOST}'s password:`);

const insideBrief: Brief = {
  task: "You’re in",
  why: `Look at the prompt: it now says **${USER}@tower**. Whatever you type next would run on the server, not on your laptop.`,
  facts: withPassword,
  chips: [],
};

export const explain = (failure: Failure): Beat[] => [
  ...failure.lines.map((text) => line(text, "bad")),
  why(failure.why),
];

/** What SSH asks when no badge is saved for the tower. */
export const firstVisit = (fingerprint: string): Beat[] => [
  line(`The authenticity of host '${HOST}' can't be established.`),
  line(`ED25519 key fingerprint is ${fingerprint}.`),
  line("This key is not known by any other names."),
  line("Are you sure you want to continue connecting (yes/no)?"),
];

/** The real tower checks the password. The right one wins the level. */
export function checkPassword(state: GameState, input: string): Turn {
  if (input !== PASSWORD) {
    return {
      state,
      beats: [
        passwordPrompt,
        line("Permission denied, please try again.", "bad"),
        why(
          "Wrong password. It’s in the letter. Nothing shows while you type, and that’s normal.",
        ),
      ],
    };
  }
  return {
    state: { ...state, step: "done", mode: "command", outcome: "won" },
    beats: [
      passwordPrompt,
      scene({ type: "say", who: "spy", text: null }),
      line(`Welcome to ${HOST}!`, "good"),
      { kind: "brief", brief: insideBrief },
      scene({ type: "enter-tower" }),
    ],
  };
}
