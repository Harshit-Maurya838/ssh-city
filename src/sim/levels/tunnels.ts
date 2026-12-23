import { line, scene, why } from "../beats";
import { ARCHIVE, HOST, USER } from "../facts";
import { parseTarget, wrongTool } from "../parse";
import type { Beat, Fact, Forward, GameState, Level, Turn } from "../types";
import { explain, letter, refuse } from "./shared";

const DOOR = 8080;
const MIDDLE = `${DOOR}:${ARCHIVE}:80`;
const URL = `http://localhost:${DOOR}`;

const facts: Fact[] = [
  ...letter,
  { label: "Archive", value: ARCHIVE },
  { label: "Archive’s door", value: "80" },
  { label: "Door on your laptop", value: String(DOOR) },
];

const connectBrief = (text: string): Beat => ({
  kind: "brief",
  brief: {
    task: "Read a page you can’t reach",
    why: text,
    facts,
    // In this order they fill the fewest rows on a phone.
    chips: [`80:${ARCHIVE}:${DOOR}`, "-L", "ssh", MIDDLE, USER, "@", HOST].map(
      (text) => ({ text }),
    ),
    answer: `ssh -L ${MIDDLE} ${USER}@${HOST}`,
  },
});

const readBrief = (toArchive: boolean): Beat => ({
  kind: "brief",
  brief: {
    task: "Knock on your own door",
    why: `Door ${DOOR} on your laptop ${toArchive ? "now leads to the archive" : "is open"}. When you connect, the tower looks up the name, not your laptop. It works only while the SSH session in the first window stays open.`,
    facts,
    chips: [URL, "curl"].map((text) => ({ text })),
    answer: `curl ${URL}`,
  },
});

/** Ends the session in the first window. The forward ends with it. */
function close(state: GameState): Turn {
  return {
    state: {
      ...state,
      step: "connect",
      world: {
        ...state.world,
        bridgeUp: false,
        tunnelSealed: false,
        forward: null,
      },
    },
    beats: [
      // Not an echo: that would show the prompt of the laptop.
      line(`${USER}@tower:~$ exit`),
      line(`Connection to ${HOST} closed.`),
      ...(state.world.forward ? [scene({ type: "forward", open: false })] : []),
      scene({ type: "tunnel", sealed: false }),
      scene({ type: "bridge", up: false }),
    ],
  };
}

function connect(state: GameState, input: string): Turn {
  const refused = refuse(state, input, "ssh");
  if (refused) return refused;
  const target = parseTarget(input, "ssh");
  const forward = target.ok ? target.forward : undefined;
  if (!forward) {
    return {
      state,
      beats: [
        line("This logs you in, but it opens no door on your laptop.", "bad"),
        why("Add `-L` and its three parts."),
      ],
    };
  }

  const { door, host, port } = forward;
  const logIn = [
    scene({ type: "bridge", up: true }),
    scene({ type: "tunnel", sealed: true }),
    line("Authenticated using your key. No password needed.", "good"),
  ];
  const welcome = line(`Welcome to ${HOST}!`, "good");

  if (door < 1024) {
    const closed = close(state);
    return {
      state: closed.state,
      beats: [
        ...logIn,
        line(`bind [127.0.0.1]:${door}: Permission denied`, "bad"),
        line(
          `channel_setup_fwd_listener_tcpip: cannot listen to port: ${door}`,
          "bad",
        ),
        line("Could not request local forwarding.", "bad"),
        welcome,
        ...closed.beats,
        connectBrief(
          door === 80 && port === DOOR
            ? "The ports are swapped. The first number is the door on your laptop, the last one is the archive’s door. Doors below 1024 also need admin rights."
            : "Doors below 1024 on your laptop need admin rights.",
        ),
      ],
    };
  }
  if (door !== DOOR) {
    return {
      state,
      beats: [
        line(`Door ${door} can work too, but this level uses ${DOOR}.`, "bad"),
        why(`Make \`${DOOR}\` the first part.`),
      ],
    };
  }

  return {
    state: {
      ...state,
      step: "read",
      world: {
        ...state.world,
        bridgeUp: true,
        tunnelSealed: true,
        forward: { host, port },
      },
    },
    beats: [
      ...logIn,
      scene({ type: "forward", open: true }),
      welcome,
      line(
        "(The first window is now on the tower. This is a second window on your laptop.)",
      ),
      readBrief(leadsTo({ host, port }) === "archive"),
    ],
  };
}

/** Names the tower uses for itself, seen from the tower. */
const TOWER_NAMES = ["localhost", "127.0.0.1", HOST];

/** What the tower finds at the end of the forward. */
function leadsTo({ host, port }: Forward) {
  if (host !== ARCHIVE && !TOWER_NAMES.includes(host)) return "no-name";
  if (host === ARCHIVE) return port === 80 ? "archive" : "archive-closed";
  return port === 80 ? "tower" : "tower-closed";
}

const TOWER_PAGE = [
  line("<h1>The tower</h1>"),
  line("<p>You are at the front door.</p>"),
];

/** Knocks on door 8080 while the tunnel is open. */
function knock(state: GameState, forward: Forward, https: boolean): Turn {
  const end = leadsTo(forward);
  if (https && (end === "archive" || end === "tower")) {
    return {
      state,
      beats: [
        line(
          "curl: (35) TLS connect error: error:0A00010B:SSL routines::wrong version number",
          "bad",
        ),
        why("This page uses plain `http://`, not `https://`."),
      ],
    };
  }
  if (end === "archive") {
    return {
      state: { ...state, step: "done", outcome: "won" },
      beats: [
        scene({ type: "parcel", to: "archive", page: true }),
        line("<h1>The archive</h1>", "good"),
        line("<p>You came through the tower.</p>", "good"),
        scene({ type: "pause" }),
      ],
    };
  }

  const closed = close(state);
  const { host, port } = forward;
  const error =
    end !== "no-name"
      ? "Connection refused"
      : host
        ? "Name or service not known"
        : "No address associated with hostname";
  const whose = end === "archive-closed" ? "the archive" : "the tower";
  return {
    state: closed.state,
    beats:
      end === "tower"
        ? [
            scene({ type: "parcel", to: "tower", page: true }),
            ...TOWER_PAGE,
            ...closed.beats,
            connectBrief(
              `That’s the tower’s own page. The tower looks up the middle part, so **${host}** there means the tower.`,
            ),
          ]
        : [
            scene({
              type: "parcel",
              to: end === "archive-closed" ? "archive" : "tower",
              page: false,
            }),
            line(
              https
                ? "curl: (35) Send failure: Broken pipe"
                : "curl: (56) Recv failure: Connection reset by peer",
              "bad",
            ),
            line("(In the first window, ssh says:)"),
            line(
              `channel 3: open failed: connect failed: ${error}`,
              "bad",
            ),
            ...closed.beats,
            connectBrief(
              end === "no-name"
                ? "The tower looks up the middle part, and it doesn’t know this name."
                : `The tunnel opened, but nobody answers at door ${port} of ${whose}. The archive’s web page is behind door **80**.`,
            ),
          ],
  };
}

/** Runs curl on the laptop. Any path gets the same page. */
function curl(state: GameState, input: string): Turn {
  const say = (reason: string, ...errors: string[]): Turn => ({
    state,
    beats: [...errors.map((text) => line(text, "bad")), why(reason)],
  });
  const address = input
    .replace(/["']/g, "")
    .split(/\s+/)
    .slice(1)
    .find((word) => !word.startsWith("-"));
  if (!address) {
    return say(
      "Write the address of the page after `curl`.",
      "curl: (2) no URL specified",
      "curl: try 'curl --help' for more information",
    );
  }
  const parts = /^(?:(https?):\/\/)?([^/:@]+)(?::(\d{1,5}))?(?:\/.*)?$/i.exec(
    address,
  );
  if (!parts) {
    return say(
      "An address looks like `http://host:port`.",
      "The game can’t read that address.",
    );
  }
  const https = parts[1]?.toLowerCase() === "https";
  const host = parts[2].toLowerCase();
  const port = Number(parts[3] ?? (https ? 443 : 80));

  if (host === "localhost" || host === "127.0.0.1") {
    const { forward } = state.world;
    if (forward && port === DOOR) return knock(state, forward, https);
    return say(
      forward
        ? `Nothing waits behind door ${port} on your laptop. Your tunnel starts at door ${DOOR}.`
        : `**localhost** is your own laptop. Nothing waits behind door ${port} yet. Open the tunnel first.`,
      `curl: (7) Failed to connect to ${host}:${port} after 0 ms: Could not connect to server`,
    );
  }
  if (host === HOST) {
    if (port !== (https ? 443 : 80)) {
      return say(
        "You need the page of the archive, not one from the tower.",
        "The game has no web page at that door.",
      );
    }
    return {
      state,
      beats: [
        ...TOWER_PAGE,
        why("That’s the tower’s own page. You need the one from the archive."),
      ],
    };
  }
  return say(
    host === ARCHIVE
      ? "Your laptop doesn’t know this name. Only the tower can find the archive."
      : "Your laptop doesn’t know this name.",
    `curl: (6) Could not resolve host: ${host}`,
  );
}

function read(state: GameState, input: string): Turn {
  const [name] = input.split(/\s+/);
  if (name !== "ssh") return { state, beats: explain(wrongTool(name, "curl")) };
  const { forward } = state.world;
  if (forward && leadsTo(forward) === "archive") {
    return {
      state,
      beats: [
        line("Your tunnel is already open in the first window.", "bad"),
        why(`Read the page with \`curl ${URL}\`.`),
      ],
    };
  }
  // The player saw the mistake before curl did, so start over.
  const closed = close(state);
  const again = connect(closed.state, input);
  return {
    state: again.state,
    beats: [
      ...closed.beats,
      connectBrief("The old tunnel is closed. Try again."),
      ...again.beats,
    ],
  };
}

export const tunnels: Level = {
  id: 4,
  start: () => ({
    state: {
      level: 4,
      step: "connect",
      mode: "command",
      world: {
        knownHost: "real",
        impostor: false,
        bridgeUp: false,
        tunnelSealed: false,
        hasKeyPair: true,
        padlockOnTower: true,
        forward: null,
      },
      outcome: "playing",
    },
    beats: [
      connectBrief(
        "Behind the tower stands an **archive** with a web page. Only the tower can reach it. `-L` opens a door on **your laptop** that leads there through SSH: your door, then the archive, then its door.",
      ),
    ],
  }),
  play(state, input) {
    if (/^curl(\s|$)/.test(input)) return curl(state, input);
    switch (state.step) {
      case "connect":
        return connect(state, input);
      case "read":
        return read(state, input);
      default:
        throw new Error(`Level 4 has no step called ${state.step}`);
    }
  },
};
