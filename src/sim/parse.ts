import { HOST, LAPTOP_USER, USER } from "./facts";

export type Tool = "ssh" | "ssh-copy-id";
export type Failure = { ok: false; lines: string[]; why: string };
export type Target = {
  ok: true;
  user: string;
  host: string;
  port: number;
  userGiven: boolean;
};

export const REAL_TOOLS = ["ssh", "ssh-keygen", "ssh-copy-id", "scp", "sftp", "rsync"];

// Option letters from the OpenSSH 10.6 usage messages.
const OPTIONS = {
  ssh: { alone: "46AaCfGgKkMNnqsTtVvXxYyZ", withValue: "BbcDEeFIiJLlmOoPpQRSWw" },
  "ssh-copy-id": { alone: "fnsx", withValue: "Fiopt" },
};

const fail = (why: string, ...lines: string[]): Failure => ({
  ok: false,
  lines,
  why,
});

const usage = (tool: Tool) => `usage: ${tool} [user@]host`;

// ssh-copy-id runs ssh and puts its own name in front of ssh's errors.
const sshError = (tool: Tool, text: string) =>
  `${tool === "ssh" ? "" : "/usr/bin/ssh-copy-id: ERROR: "}ssh: ${text}`;

/** Reads the command the way OpenSSH does. It does not judge the user or port. */
export function parseTarget(input: string, tool: Tool): Target | Failure {
  const words = input.trim().split(/\s+/);
  const name = words[0];
  if (name !== tool) {
    return fail(
      `That isn’t the command for this step. Start with \`${tool}\`.`,
      REAL_TOOLS.includes(name)
        ? `${name} is a real command, but it isn’t what this step needs.`
        : `${name}: command not found`,
    );
  }

  const { alone, withValue } = OPTIONS[tool];
  let destination: string | undefined;
  let user: string | undefined;
  let port: number | undefined;
  let extra: string | undefined;

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const isOption = /^-./.test(word);
    if (!isOption || (destination !== undefined && tool === "ssh-copy-id")) {
      if (destination !== undefined) {
        // ssh runs the rest on the server. ssh-copy-id allows nothing here.
        extra = word;
        break;
      }
      destination = word;
      continue;
    }
    for (let j = 1; j < word.length; j++) {
      const letter = word[j];
      if (alone.includes(letter)) continue;
      if (!withValue.includes(letter)) {
        return fail(
          `\`${tool}\` has no option called \`-${letter}\`. You don’t need one here.`,
          `unknown option -- ${letter}`,
          usage(tool),
        );
      }
      let value = word.slice(j + 1);
      if (!value) {
        const next = words[i + 1];
        // In ssh-copy-id, the file name after -i can be left out.
        const skipped =
          tool === "ssh-copy-id" &&
          letter === "i" &&
          (next === undefined ||
            next.startsWith("-") ||
            (i + 2 === words.length && !next.endsWith(".pub")));
        if (skipped) break;
        if (next === undefined) {
          return fail(
            `\`-${letter}\` needs a value after it.`,
            `option requires an argument -- ${letter}`,
            usage(tool),
          );
        }
        value = next;
        i++;
      }
      if (letter === "p") {
        const number = /^\d+$/.test(value) ? Number(value) : 0;
        if (number < 1 || number > 65535) {
          return fail(
            "A port is a number from 1 to 65535. SSH uses door 22 by default.",
            `Bad port '${value}'`,
          );
        }
        port ??= number;
      }
      if (letter === "l" && tool === "ssh") user ??= value;
      break;
    }
  }

  if (destination === undefined) {
    return fail(
      "Add who you are and where you’re going: `user@host`.",
      usage(tool),
    );
  }
  if (/^@|@$/.test(destination) || extra?.startsWith("@")) {
    return fail(
      "Write the username, the @ and the server with no spaces between them.",
      usage(tool),
    );
  }
  if (extra !== undefined && tool === "ssh-copy-id") {
    return fail(
      "The server comes last. Put options such as `-p` before it.",
      usage(tool),
    );
  }

  const at = destination.lastIndexOf("@");
  if (at >= 0) user ??= destination.slice(0, at);
  const host = destination.slice(at + 1).toLowerCase();
  if (host !== HOST) {
    return fail(
      host === USER
        ? `**${USER}** is a person, not a place. The server’s address goes after the @.`
        : `No server has that name. After the @ comes the full address: \`${HOST}\`.`,
      sshError(
        tool,
        `Could not resolve hostname ${host}: Name or service not known`,
      ),
    );
  }
  return {
    ok: true,
    user: user ?? LAPTOP_USER,
    host,
    port: port ?? 22,
    userGiven: user !== undefined,
  };
}

/** Says what the tower answers at a wrong port, or null for port 22. */
export function checkPort(port: number, tool: Tool): Failure | null {
  if (port === 22) return null;
  if (port === 80 || port === 443) {
    return fail(
      `Door ${port} is for websites. SSH waits behind door **22**.`,
      "kex_exchange_identification: Connection closed by remote host",
    );
  }
  return fail(
    `Nobody answers at door ${port}. SSH waits behind door **22**, which it uses by default.`,
    sshError(tool, `connect to host ${HOST} port ${port}: Connection refused`),
  );
}
