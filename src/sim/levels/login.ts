import { line, scene, why } from "../beats";
import { HOST, PASSWORD, REAL_FINGERPRINT, USER } from "../facts";
import { checkPort, parseTarget, type Failure } from "../parse";
import type { Beat, Brief, Fact, GameState, Level, Turn } from "../types";

const letter: Fact[] = [
  { label: "Username", value: USER },
  { label: "Server", value: HOST },
];
const withPassword: Fact[] = [
  ...letter,
  { label: "Password", value: PASSWORD, hot: true },
];

const connectBrief = (text: string): Beat => ({
  kind: "brief",
  brief: {
    task: "Cross to the tower",
    why: text,
    facts: letter,
    chips: ["@", HOST, "ssh", USER].map((word) => ({ text: word })),
    answer: `ssh ${USER}@${HOST}`,
  },
});

const badgeBrief: Brief = {
  task: "Is this the real tower?",
  why: "It’s your first visit, so your laptop can’t recognise this server yet. Compare the fingerprint in the terminal with the one in your letter.",
  facts: [
    ...letter,
    { label: "Fingerprint in your letter", value: REAL_FINGERPRINT, hot: true },
  ],
  chips: [{ text: "yes" }, { text: "no" }],
};

const passwordBrief: Brief = {
  task: `Prove that you’re ${USER}`,
  why: "The tunnel is **encrypted**: people outside can’t read what passes through. Now type your password. Nothing shows while you type, and that’s normal.",
  facts: withPassword,
  chips: [{ text: PASSWORD, replace: true }],
};

const insideBrief: Brief = {
  task: "You’re in",
  why: `Look at the prompt: it now says **${USER}@tower**. Whatever you type next would run on the server, not on your laptop.`,
  facts: withPassword,
  chips: [],
};

const explain = (failure: Failure): Beat[] => [
  ...failure.lines.map((text) => line(text, "bad")),
  why(failure.why),
];

function connect(state: GameState, input: string): Turn {
  const target = parseTarget(input, "ssh");
  if (!target.ok) return { state, beats: explain(target) };
  const wrongPort = checkPort(target.port, "ssh");
  if (wrongPort) return { state, beats: explain(wrongPort) };

  const { user, userGiven } = target;
  if (user !== USER) {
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

  return {
    state: {
      ...state,
      step: "check-badge",
      mode: "yesno",
      world: { ...state.world, bridgeUp: true },
    },
    beats: [
      why(
        "A connection is opening to **door 22**, the one SSH uses. Doors 80 and 443 are for websites.",
      ),
      scene({ type: "bridge", up: true }),
      scene({ type: "say", who: "guard", text: "Welcome. Here’s my badge." }),
      scene({ type: "badge", show: true, from: "real" }),
      scene({ type: "say", who: "guard", text: null }),
      line(`The authenticity of host '${HOST}' can't be established.`),
      line(`ED25519 key fingerprint is ${REAL_FINGERPRINT}.`),
      line("This key is not known by any other names."),
      line("Are you sure you want to continue connecting (yes/no)?"),
      { kind: "brief", brief: badgeBrief },
    ],
  };
}

function checkBadge(state: GameState, input: string): Turn {
  switch (input.toLowerCase()) {
    case "yes":
      return {
        state: {
          ...state,
          step: "password",
          mode: "password",
          world: { ...state.world, knownHost: "real", tunnelSealed: true },
        },
        beats: [
          line(
            `Warning: Permanently added '${HOST}' (ED25519) to the list of known hosts.`,
            "good",
          ),
          scene({ type: "save-badge" }),
          why(
            "Your laptop saves the badge in a file called **known_hosts**, so it will recognise the tower next time.",
          ),
          scene({ type: "tunnel", sealed: true }),
          scene({ type: "badge", show: false, from: "real" }),
          scene({ type: "say", who: "spy", text: "I can’t see inside!" }),
          { kind: "brief", brief: passwordBrief },
        ],
      };
    case "no":
      return {
        state: {
          ...state,
          step: "connect",
          mode: "command",
          world: { ...state.world, bridgeUp: false },
        },
        beats: [
          line("Host key verification failed.", "bad"),
          scene({ type: "badge", show: false, from: "real" }),
          scene({ type: "bridge", up: false }),
          connectBrief(
            "Saying no is always safe. This time the fingerprint **did** match your letter, so connect again and accept it.",
          ),
        ],
      };
    default:
      return { state, beats: [line("Please type 'yes' or 'no':")] };
  }
}

function checkPassword(state: GameState, input: string): Turn {
  const prompt = line(`${USER}@${HOST}'s password:`);
  if (input !== PASSWORD) {
    return {
      state,
      beats: [
        prompt,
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
      prompt,
      scene({ type: "say", who: "spy", text: null }),
      line(`Welcome to ${HOST}!`, "good"),
      { kind: "brief", brief: insideBrief },
      scene({ type: "enter-tower" }),
    ],
  };
}

export const login: Level = {
  id: 1,
  start: () => ({
    state: {
      level: 1,
      step: "connect",
      mode: "command",
      world: {
        knownHost: "none",
        impostor: false,
        bridgeUp: false,
        tunnelSealed: false,
        hasKeyPair: false,
        padlockOnTower: false,
      },
      outcome: "playing",
    },
    beats: [
      connectBrief(
        "The tower is a **server**: a computer that stays on and waits for visitors. Type `ssh`, then who you are, then **@**, then where you’re going.",
      ),
    ],
  }),
  play(state, input) {
    switch (state.step) {
      case "connect":
        return connect(state, input);
      case "check-badge":
        return checkBadge(state, input);
      case "password":
        return checkPassword(state, input);
      default:
        throw new Error(`Level 1 has no step called ${state.step}`);
    }
  },
};
