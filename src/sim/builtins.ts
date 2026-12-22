import { HOST, LAPTOP_USER, REAL_FINGERPRINT, USER } from "./facts";
import type { Beat, World } from "./types";

type Tone = Extract<Beat, { kind: "line" }>["tone"];

const HOME = `/home/${LAPTOP_USER}`;
const SSH_DIR = `${HOME}/.ssh`;
const PRIVATE_KEY = `${SSH_DIR}/id_ed25519`;

const line = (text: string, tone?: Tone): Beat =>
  tone ? { kind: "line", text, tone } : { kind: "line", text };
const why = (text: string): Beat => ({ kind: "why", text });

/** The files on the laptop right now, with their text. */
function laptopFiles(world: World): Record<string, string[]> {
  return {
    // The password is left out: the game never prints one in the terminal.
    [`${HOME}/letter.txt`]: [
      `Welcome! Username: ${USER}  Server: ${HOST}`,
      `Fingerprint: ${REAL_FINGERPRINT}`,
      "Password: look in the task panel when you need it.",
    ],
    ...(world.knownHost !== "none" && {
      [`${SSH_DIR}/known_hosts`]: [
        `${HOST} ssh-ed25519 AAAAC3Nz… (the saved host key)`,
      ],
    }),
    ...(world.hasKeyPair && {
      [PRIVATE_KEY]: ["-----BEGIN OPENSSH PRIVATE KEY-----", "(hidden)"],
      [`${PRIVATE_KEY}.pub`]: [
        `ssh-ed25519 AAAAC3NzaC1lZDI1… ${LAPTOP_USER}@laptop`,
      ],
    }),
  };
}

// The shell replaces ~ before the command sees it, so errors show the full path.
const expandHome = (path: string) => path.replace(/^~(?=\/|$)/, HOME);

function fullPath(path: string) {
  const parts = path.split("/").filter((part) => part && part !== ".");
  return path.startsWith("/")
    ? `/${parts.join("/")}`
    : [HOME, ...parts].join("/");
}

function ls(args: string[], world: World): Beat[] {
  const files = laptopFiles(world);
  const path = expandHome(args.find((arg) => !arg.startsWith("-")) ?? ".");
  const full = fullPath(path);
  if (full in files) return [line(path)];
  if (full === HOME) return [line("letter.txt")];
  if (full === SSH_DIR) {
    const names = Object.keys(files)
      .filter((file) => file.startsWith(`${SSH_DIR}/`))
      .map((file) => file.slice(SSH_DIR.length + 1));
    return [line(names.join("  ") || "(empty)")];
  }
  return [line(`ls: cannot access '${path}': No such file or directory`)];
}

function cat(args: string[], world: World): Beat[] {
  const files = laptopFiles(world);
  const paths = args.filter((arg) => !arg.startsWith("-")).map(expandHome);
  if (!paths.length) {
    return [why("Write a file name after `cat`, such as `cat letter.txt`.")];
  }
  return paths.flatMap((path) => {
    const full = fullPath(path);
    if (full === HOME || full === SSH_DIR) {
      return [line(`cat: ${path}: Is a directory`)];
    }
    if (!(full in files)) {
      const missing = line(`cat: ${path}: No such file or directory`);
      return `${SSH_DIR}/${path}` in files
        ? [missing, why(`That file is in another folder: \`~/.ssh/${path}\`.`)]
        : [missing];
    }
    const text = files[full].map((row) => line(row));
    return full === PRIVATE_KEY
      ? [
          ...text,
          why(
            "That’s your private key. Never paste it into a chat, a website or a GitHub repo.",
          ),
        ]
      : text;
  });
}

/** Runs a helper command, or returns null when the level must handle the input. */
export function runBuiltin(input: string, world: World): Beat[] | null {
  const [name, ...args] = input.trim().split(/\s+/);
  switch (name) {
    case "":
      return [];
    case "clear":
      return [{ kind: "clear" }];
    case "help":
      return [
        line(
          "Useful here: ssh, ssh-keygen, ssh-copy-id, ls ~/.ssh, cat, whoami, clear",
        ),
      ];
    case "whoami":
      return [
        line(LAPTOP_USER),
        why(
          `On your laptop you are ${LAPTOP_USER}. On the tower your username is ${USER}. The two can be different.`,
        ),
      ];
    case "pwd":
      return [line(HOME)];
    case "ls":
      return ls(args, world);
    case "cat":
      return cat(args, world);
    case "exit":
      return [line("You are already on your own laptop.")];
    case "telnet":
      return [
        line(`Trying ${HOST}… stopped by the game.`, "bad"),
        why(
          "Telnet did this job before SSH, but it sends everything as plain text, passwords included.",
        ),
      ];
    case "scp":
    case "rsync":
    case "sftp":
      if (!/id_ed25519(?!\.pub\b)/.test(input)) return null;
      return [
        line("Stopped by the game: that is your private key.", "bad"),
        why(
          "The private key never leaves your laptop. Send the public half with `ssh-copy-id`.",
        ),
      ];
    default:
      return null;
  }
}
