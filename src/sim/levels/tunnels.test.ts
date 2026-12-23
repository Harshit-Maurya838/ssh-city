import { expect, test } from "vitest";
import { ARCHIVE, HOST } from "../facts";
import { play, start } from "../game";
import type { Beat } from "../types";

const tunnel = (forward: string) => `ssh -L ${forward} asha@${HOST}`;
const GOOD = tunnel(`8080:${ARCHIVE}:80`);
const READ = "curl http://localhost:8080";

/** Plays a whole run. `last` holds only the beats of the last input. */
function run(...inputs: string[]) {
  let { state, beats } = start(4);
  for (const input of inputs) ({ state, beats } = play(state, input));
  return { state, last: beats };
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
        return Object.values(beat.event).join(" ");
      default:
        return beat.kind;
    }
  });
/** The explanation the player reads at the end of a turn. */
const reason = (beats: Beat[]) =>
  beats.reduce(
    (text, beat) =>
      beat.kind === "why" ? beat.text : beat.kind === "brief" ? beat.brief.why : text,
    "",
  );

const EXIT = ["asha@tower:~$ exit", `Connection to ${HOST} closed.`];
const DOWN = ["tunnel false", "bridge false"];
const RETRY = "brief: Read a page you can’t reach";

test("a perfect run wins in two lines", () => {
  const opened = run(GOOD);
  expect(outline(opened.last)).toEqual([
    GOOD,
    "bridge true",
    "tunnel true",
    "Authenticated using your key. No password needed.",
    "forward true",
    `Welcome to ${HOST}!`,
    "(The first window is now on the tower. This is a second window on your laptop.)",
    "brief: Knock on your own door",
  ]);
  expect(reason(opened.last)).toContain("now leads to the archive. When you connect, the tower");
  expect(opened.state).toMatchObject({
    step: "read",
    world: { bridgeUp: true, tunnelSealed: true, forward: { host: ARCHIVE, port: 80 } },
  });

  const { state, last } = run(GOOD, READ);
  expect(outline(last)).toEqual([
    READ,
    "parcel archive true",
    "<h1>The archive</h1>",
    "<p>You came through the tower.</p>",
    "pause",
  ]);
  expect(state).toMatchObject({ outcome: "won", world: { bridgeUp: true } });
});

test("both orders of the ports are offered, and the answer is the right one", () => {
  const [first] = start(4).beats;
  if (first.kind !== "brief") throw new Error("No brief");
  const chips = first.brief.chips.map((chip) => chip.text);
  expect(chips).toEqual(expect.arrayContaining([`8080:${ARCHIVE}:80`, `80:${ARCHIVE}:8080`]));
  expect(first.brief.answer).toBe(GOOD);
});

test.each([
  "curl localhost:8080",
  "curl localhost:8080/",
  "curl http://localhost:8080/",
  "curl -s 'http://LOCALHOST:8080'",
  "curl 127.0.0.1:8080",
])("%s reads the page too", (input) => {
  expect(run(GOOD, input).state.outcome).toBe("won");
});

test.each([
  `ssh asha@${HOST} -L 8080:${ARCHIVE}:80`,
  `ssh -N -L8080:${ARCHIVE}:80 asha@${HOST}`,
  tunnel(`localhost:8080:${ARCHIVE.toUpperCase()}:80`),
])("%s opens the tunnel too", (input) => {
  expect(run(input).state).toEqual(run(GOOD).state);
});

test.each([
  [`curl http://${ARCHIVE}`, `curl: (6) Could not resolve host: ${ARCHIVE}`, "Only the tower can find"],
  [READ, "curl: (7) Failed to connect to localhost:8080 after 0 ms: Could not connect to server", "Open the tunnel first"],
  ["curl https://localhost:8080", "curl: (7) Failed to connect to localhost:8080 after 0 ms: Could not connect to server", "Open the tunnel first"],
  ["curl localhost", "curl: (7) Failed to connect to localhost:80 after 0 ms: Could not connect to server", "door 80 yet"],
  ["curl ftp://localhost", "The game can’t read that address.", "`http://host:port`"],
  [tunnel(`8080:${ARCHIVE}`), `Bad local forwarding specification '8080:${ARCHIVE}'`, "three parts"],
  [tunnel("8080"), "Bad local forwarding specification '8080'", "three parts"],
  [tunnel(`8080:${ARCHIVE}:`), `Bad local forwarding specification '8080:${ARCHIVE}:'`, "three parts"],
  [`ssh -L asha@${HOST}`, `Bad local forwarding specification 'asha@${HOST}'`, "three parts"],
  [tunnel(`abc:${ARCHIVE}:80`), `Bad local forwarding specification 'abc:${ARCHIVE}:80'`, "are doors"],
  [tunnel(`8080:${ARCHIVE}:99999`), `Bad local forwarding specification '8080:${ARCHIVE}:99999'`, "are doors"],
  [tunnel(`9000:${ARCHIVE}:80`), "Door 9000 can work too, but this level uses 8080.", "Make `8080` the first part."],
  [`ssh asha@${HOST}`, "This logs you in, but it opens no door on your laptop.", "Add `-L`"],
  ["ssh-keygen", "ssh-keygen is a real command, but it isn’t what this step needs.", "Start with `ssh`"],
])("%s is refused and explained before the tunnel", (input, error, text) => {
  const { state, last } = run(input);
  expect(state).toEqual(start(4).state);
  expect(outline(last)).toEqual([input, error, "why"]);
  expect(reason(last)).toContain(text);
});

test.each([
  [`curl http://${ARCHIVE}`, `curl: (6) Could not resolve host: ${ARCHIVE}`, "Only the tower can find"],
  ["curl localhost:9000", "curl: (7) Failed to connect to localhost:9000 after 0 ms: Could not connect to server", "starts at door 8080"],
  ["curl https://localhost:8080", "curl: (35) TLS connect error: error:0A00010B:SSL routines::wrong version number", "plain `http://`"],
  [GOOD, "Your tunnel is already open in the first window.", "Read the page"],
  ["hello", "hello: command not found", "Start with `curl`"],
])("%s leaves the open tunnel alone", (input, error, text) => {
  const { state, last } = run(GOOD, input);
  expect(state).toEqual(run(GOOD).state);
  expect(outline(last)).toEqual([input, error, "why"]);
  expect(reason(last)).toContain(text);
});

test("curl without an address, and the tower’s own page", () => {
  expect(outline(run("curl").last)).toEqual([
    "curl",
    "curl: (2) no URL specified",
    "curl: try 'curl --help' for more information",
    "why",
  ]);
  expect(outline(run(`curl http://${HOST}`).last)).toContain("<h1>The tower</h1>");
  expect(run(`curl http://${HOST}`).state).toEqual(start(4).state);
});

test.each([
  [`80:${ARCHIVE}:8080`, 80, "The ports are swapped."],
  [`80:${ARCHIVE}:80`, 80, "Doors below 1024 on your laptop need admin rights."],
  [`443:${ARCHIVE}:8080`, 443, "Doors below 1024 on your laptop need admin rights."],
])("-L %s logs in but can't open the door", (forward, door, text) => {
  const input = tunnel(forward);
  const { state, last } = run(input);
  expect(outline(last)).toEqual([
    input,
    "bridge true",
    "tunnel true",
    "Authenticated using your key. No password needed.",
    `bind [127.0.0.1]:${door}: Permission denied`,
    `channel_setup_fwd_listener_tcpip: cannot listen to port: ${door}`,
    "Could not request local forwarding.",
    `Welcome to ${HOST}!`,
    ...EXIT,
    ...DOWN,
    RETRY,
  ]);
  expect(reason(last)).toContain(text);
  expect(state).toEqual(start(4).state);
});

test.each([
  [`8080:${ARCHIVE}:81`, "archive", "Connection refused", "door 81 of the archive"],
  ["8080:localhost:8080", "tower", "Connection refused", "door 8080 of the tower"],
  ["8080::80", "tower", "No address associated with hostname", "doesn’t know this name"],
  ["8080:archive:80", "tower", "Name or service not known", "doesn’t know this name"],
])("-L %s opens, but the page doesn't", (forward, to, error, text) => {
  const opened = run(tunnel(forward));
  expect(opened.state.step).toBe("read");
  expect(reason(opened.last)).not.toContain("leads to the archive");

  const { state, last } = run(tunnel(forward), READ);
  expect(outline(last)).toEqual([
    READ,
    `parcel ${to} false`,
    "curl: (56) Recv failure: Connection reset by peer",
    "(In the first window, ssh says:)",
    `channel 3: open failed: connect failed: ${error}`,
    ...EXIT,
    "forward false",
    ...DOWN,
    RETRY,
  ]);
  expect(reason(last)).toContain(text);
  expect(state).toEqual(start(4).state);
});

test("localhost in the middle is the tower", () => {
  const { state, last } = run(tunnel("8080:localhost:80"), READ);
  expect(outline(last)).toEqual(
    expect.arrayContaining(["parcel tower true", "<h1>The tower</h1>", ...EXIT]),
  );
  expect(reason(last)).toContain("**localhost** there means the tower");
  expect(state).toEqual(start(4).state);
});

test("https fails in its own way when the tunnel leads nowhere", () => {
  const { last } = run(tunnel(`8080:${ARCHIVE}:81`), "curl https://localhost:8080");
  expect(outline(last)).toContain("curl: (35) Send failure: Broken pipe");
});

test("a wrong tunnel can be replaced before curl", () => {
  const { state, last } = run(tunnel(`8080:${ARCHIVE}:81`), GOOD);
  expect(outline(last).slice(1, 3)).toEqual(EXIT);
  expect(state).toEqual(run(GOOD).state);
});

test("the player stays on the laptop and never needs a password", () => {
  const all = [GOOD, READ].map((_, index, inputs) => run(...inputs.slice(0, index + 1)));
  const text = JSON.stringify(all);
  expect(text).not.toContain("enter-tower");
  expect(text).not.toContain("password:");
});
