import { line, scene, why } from "../beats";
import {
  FAKE_FINGERPRINT,
  HOST,
  LAPTOP_USER,
  PASSWORD,
  REAL_FINGERPRINT,
  USER,
} from "../facts";
import { checkPort, parseTarget } from "../parse";
import type { Beat, Brief, Chip, Fact, GameState, Level, Turn } from "../types";
import {
  ADDED,
  checkPassword,
  CONNECT,
  connectChips,
  explain,
  firstVisit,
  letter,
  passwordPrompt,
  withPassword,
} from "./shared";

const KNOWN_HOSTS = `/home/${LAPTOP_USER}/.ssh/known_hosts`;
const FORGET = `ssh-keygen -R ${HOST}`;
const forgotten = [
  line(`# Host ${HOST} found: line 1`),
  line(`${KNOWN_HOSTS} updated.`),
];

const facts: Fact[] = [...letter, { label: "Password", value: PASSWORD }];
const askAdmin: Chip = { text: "Ask the admin", action: "ask-admin" };
const connectAgain: Chip = { text: CONNECT, replace: true };

const brief = (
  task: string,
  text: string,
  rest: Partial<Brief> = {},
): Beat => ({
  kind: "brief",
  brief: { task, why: text, facts, chips: [], ...rest },
});
const toConnect = { chips: connectChips, answer: CONNECT };

const visitRealTower = brief(
  "Now visit the real tower",
  "The impostor is gone. Connect once more and watch what the terminal says this time.",
  toConnect,
);

function forget(state: GameState, host: string, extra: string): Turn {
  if (!host || extra) {
    return { state, beats: [line("usage: ssh-keygen -R hostname", "bad")] };
  }
  if (host.toLowerCase() !== HOST || state.world.knownHost === "none") {
    return { state, beats: [line(`Host ${host} not found in ${KNOWN_HOSTS}`)] };
  }
  return {
    state: { ...state, world: { ...state.world, knownHost: "none" } },
    beats: [
      ...forgotten,
      scene({ type: "forget-badge" }),
      brief(
        "The warning is gone. Is the danger?",
        "You made your laptop **forget** the real badge, so it can’t warn you any more. Many people paste this command without checking first.",
        state.world.impostor ? { chips: [askAdmin, connectAgain] } : toConnect,
      ),
    ],
  };
}

function connect(state: GameState, input: string): Turn {
  const removal = /^ssh-keygen\s+-R\s*(\S*)\s*(.*)$/.exec(input);
  if (removal) return forget(state, removal[1], removal[2]);

  const target = parseTarget(input, "ssh");
  if (!target.ok) return { state, beats: explain(target) };
  const wrongPort = checkPort(target.port, "ssh");
  if (wrongPort) return { state, beats: explain(wrongPort) };

  const { impostor, knownHost, bridgeUp } = state.world;
  const changed = impostor && knownHost === "real";
  // SSH checks the badge before the username, so the warning comes first.
  if (target.user !== USER && !changed) {
    return {
      state,
      beats: [
        line(
          `${target.user}@${HOST}: Permission denied (publickey,password).`,
          "bad",
        ),
        why(`Use **${USER}** as the username and leave the port out.`),
      ],
    };
  }

  const world = { ...state.world, bridgeUp: true };
  const arrive = bridgeUp ? [] : [scene({ type: "bridge", up: true })];
  if (!impostor && knownHost === "real") return trusted({ ...state, world }, arrive);

  const meet = impostor
    ? [
        ...arrive,
        scene({ type: "say", who: "guard", text: "Come in, come in!" }),
        scene({ type: "badge", show: true, from: "fake" }),
        scene({ type: "say", who: "guard", text: null }),
      ]
    : [...arrive, scene({ type: "badge", show: true, from: "real" })];

  if (changed) {
    return {
      state: { ...state, world },
      beats: [
        ...meet,
        line("WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!", "warning"),
        line("IT IS POSSIBLE THAT SOMEONE IS DOING SOMETHING NASTY!", "bad"),
        line(
          "The fingerprint for the ED25519 key sent by the remote host is",
          "bad",
        ),
        line(`${FAKE_FINGERPRINT}.`, "bad"),
        line("Please contact your system administrator.", "bad"),
        line("Host key verification failed.", "bad"),
        brief(
          "The badges don’t match",
          "Compare the badge you saved with the one the tower shows. SSH has **refused** to continue. What will you do?",
          { chips: [askAdmin, { text: FORGET, replace: true }] },
        ),
      ],
    };
  }

  return {
    state: { ...state, step: "check-badge", mode: "yesno", world },
    beats: [
      ...meet,
      ...firstVisit(impostor ? FAKE_FINGERPRINT : REAL_FINGERPRINT),
      impostor
        ? brief(
            "It looks like a first visit",
            `Your laptop has nothing to compare with now. Your letter says the fingerprint is \`${REAL_FINGERPRINT.slice(0, 19)}…\``,
            { chips: [{ text: "yes" }, { text: "no" }, askAdmin] },
          )
        : brief(
            "Compare it properly this time",
            "Your laptop forgot the badge, so it asks again. Check it against the one the admin gave you.",
            {
              facts: [
                ...facts,
                {
                  label: "Fingerprint from the admin",
                  value: REAL_FINGERPRINT,
                  hot: true,
                },
              ],
              chips: [{ text: "yes" }, { text: "no" }],
            },
          ),
    ],
  };
}

/** The saved badge matches the real tower, so only the password is left. */
function trusted(state: GameState, before: Beat[]): Turn {
  return {
    state: {
      ...state,
      step: "password",
      mode: "password",
      world: { ...state.world, knownHost: "real", tunnelSealed: true },
    },
    beats: [
      ...before,
      scene({ type: "tunnel", sealed: true }),
      scene({ type: "badge", show: false, from: "real" }),
      brief(
        "No warning this time",
        "The badge matches the one your laptop saved, so SSH stays quiet. Enter your password.",
        { facts: withPassword, chips: [{ text: PASSWORD, replace: true }] },
      ),
    ],
  };
}

function checkBadge(state: GameState, input: string): Turn {
  const { impostor } = state.world;
  switch (input.toLowerCase()) {
    case "yes":
      if (!impostor) {
        return trusted(state, [
          line(ADDED, "good"),
          scene({ type: "save-badge" }),
        ]);
      }
      return {
        state: {
          ...state,
          step: "password",
          mode: "password",
          world: { ...state.world, knownHost: "fake", tunnelSealed: true },
        },
        beats: [
          line(ADDED),
          scene({ type: "save-badge" }),
          scene({ type: "tunnel", sealed: true }),
          brief(
            "Enter your password?",
            "The tunnel is encrypted, but encryption doesn’t tell you **who is at the other end**.",
            { chips: [{ text: PASSWORD, replace: true }, askAdmin] },
          ),
        ],
      };
    case "no":
      return {
        state: { ...state, step: "connect", mode: "command" },
        beats: [
          line("Host key verification failed.", "bad"),
          ...(impostor
            ? [
                brief(
                  "Good instinct",
                  "Now find out what’s going on before you try again.",
                  { chips: [askAdmin, connectAgain] },
                ),
              ]
            : [
                scene({ type: "badge", show: false, from: "real" }),
                visitRealTower,
              ]),
        ],
      };
    default:
      return { state, beats: [line("Please type 'yes' or 'no':")] };
  }
}

function sendPassword(state: GameState, input: string): Turn {
  if (!state.world.impostor) return checkPassword(state, input);
  // Enter on its own gives nothing away, so it doesn't lose the level.
  if (!input) {
    return {
      state,
      beats: [
        passwordPrompt,
        line("Permission denied, please try again.", "bad"),
      ],
    };
  }
  return {
    state: { ...state, step: "done", mode: "command", outcome: "lost" },
    beats: [
      passwordPrompt,
      scene({ type: "reveal-impostor" }),
      scene({ type: "say", who: "guard", text: "Thanks for the password!" }),
      // Leaves time to read the bubble before the losing screen opens.
      scene({ type: "say", who: "guard", text: null }),
    ],
  };
}

function callAdmin(state: GameState): Turn {
  const { impostor, bridgeUp, tunnelSealed, knownHost } = state.world;
  if (!impostor) return { state, beats: [] };
  const savedFake = knownHost === "fake";
  return {
    state: {
      ...state,
      step: "connect",
      mode: "command",
      world: {
        ...state.world,
        impostor: false,
        bridgeUp: false,
        tunnelSealed: false,
        knownHost: savedFake ? "none" : knownHost,
      },
    },
    beats: [
      ...(state.mode === "command" ? [] : [line("^C", "input")]),
      ...(state.mode === "password"
        ? [line("You stopped just in time.", "good")]
        : []),
      line("You called the admin.", "good"),
      line(
        `Admin: “We changed nothing. Our fingerprint is still ${REAL_FINGERPRINT}. Whoever that is, it isn’t us. Blocking them now.”`,
        "message",
      ),
      brief(
        "Caught",
        "The admin gave you the real fingerprint, and it doesn’t match. That tower is an **impostor** waiting for your password.",
      ),
      scene({ type: "reveal-impostor" }),
      // The badge has been on show since the bridge went up.
      ...(bridgeUp ? [scene({ type: "badge", show: false, from: "fake" })] : []),
      ...(tunnelSealed ? [scene({ type: "tunnel", sealed: false })] : []),
      ...(bridgeUp ? [scene({ type: "bridge", up: false })] : []),
      scene({ type: "restore-tower" }),
      // A saved fake badge would make SSH warn about the real tower.
      ...(savedFake
        ? [line(FORGET, "input"), ...forgotten, scene({ type: "forget-badge" })]
        : []),
      visitRealTower,
    ],
  };
}

export const copycat: Level = {
  id: 2,
  start: () => ({
    state: {
      level: 2,
      step: "connect",
      mode: "command",
      world: {
        knownHost: "real",
        impostor: true,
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
        "Visit the tower again",
        "A new day. Your laptop remembers the tower’s badge from last time. Use the same command as before.",
        toConnect,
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
        return sendPassword(state, input);
      default:
        throw new Error(`Level 2 has no step called ${state.step}`);
    }
  },
  act(state, action) {
    switch (action) {
      case "ask-admin":
        return callAdmin(state);
    }
  },
};
