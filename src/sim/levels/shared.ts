import { line, scene, why } from "../beats";
import { HOST, PASSWORD, USER } from "../facts";
import { checkPort, parseTarget, type Failure, type Tool } from "../parse";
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

const insideBrief = (facts: Fact[]): Brief => ({
  task: "You’re in",
  why: `Look at the prompt: it now says **${USER}@tower**. Whatever you type next would run on the server, not on your laptop.`,
  facts,
  chips: [],
});

/** The tower lets the player in. */
export const enter = (facts: Fact[]): Beat[] => [
  line(`Welcome to ${HOST}!`, "good"),
  { kind: "brief", brief: insideBrief(facts) },
  scene({ type: "enter-tower" }),
];

export const explain = (failure: Failure): Beat[] => [
  ...failure.lines.map((text) => line(text, "bad")),
  why(failure.why),
];

/** Answers a command that can't reach the tower as asha, or returns null. */
export function refuse(state: GameState, input: string, tool: Tool): Turn | null {
  const target = parseTarget(input, tool);
  if (!target.ok) return { state, beats: explain(target) };
  const wrongPort = checkPort(target.port, tool);
  if (wrongPort) return { state, beats: explain(wrongPort) };

  const { user, userGiven } = target;
  if (user === USER) return null;
  return {
    state,
    beats: [
      scene({ type: "bridge", up: true }),
      scene({
        type: "say",
        who: "guard",
        text: `I don’t know ${user.length > 12 ? "you" : user}.`,
      }),
      line(`${user}@${HOST}: Permission denied (publickey,password).`, "bad"),
      why(
        userGiven
          ? `The tower has no user with that name. Your letter says **${USER}**.`
          : `You didn’t say who you are, so SSH used your laptop’s username, **${user}**. The tower doesn’t know ${user}.`,
      ),
      scene({ type: "say", who: "guard", text: null }),
      scene({ type: "bridge", up: false }),
    ],
  };
}

/** What SSH asks when no badge is saved for the tower. */
export const firstVisit = (fingerprint: string): Beat[] => [
  line(`The authenticity of host '${HOST}' can't be established.`),
  line(`ED25519 key fingerprint is ${fingerprint}.`),
  line("This key is not known by any other names."),
  line("Are you sure you want to continue connecting (yes/no)?"),
];

export const wrongPassword = (state: GameState): Turn => ({
  state,
  beats: [
    passwordPrompt,
    line("Permission denied, please try again.", "bad"),
    why(
      "Wrong password. It’s in the letter. Nothing shows while you type, and that’s normal.",
    ),
  ],
});

/** The real tower checks the password. The right one wins the level. */
export function checkPassword(state: GameState, input: string): Turn {
  if (input !== PASSWORD) return wrongPassword(state);
  return {
    state: { ...state, step: "done", mode: "command", outcome: "won" },
    beats: [
      passwordPrompt,
      scene({ type: "say", who: "spy", text: null }),
      ...enter(withPassword),
    ],
  };
}
