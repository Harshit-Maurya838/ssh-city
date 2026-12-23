import { describe, expect, test } from "vitest";
import { runBuiltin } from "./builtins";
import { PASSWORD, REAL_FINGERPRINT } from "./facts";
import type { World } from "./types";

const fresh: World = {
  knownHost: "none",
  impostor: false,
  bridgeUp: false,
  tunnelSealed: false,
  hasKeyPair: false,
  padlockOnTower: false,
  forward: null,
};
const known: World = { ...fresh, knownHost: "real" };
const full: World = { ...known, hasKeyPair: true };

const lines = (input: string, world = fresh) =>
  runBuiltin(input, world)?.flatMap((b) => (b.kind === "line" ? [b.text] : []));
const whys = (input: string, world = fresh) =>
  runBuiltin(input, world)?.flatMap((b) => (b.kind === "why" ? [b.text] : []));

describe("simple commands", () => {
  test("help, pwd and exit", () => {
    expect(lines("help")?.[0]).toContain("ssh-copy-id");
    expect(lines("pwd")).toEqual(["/home/player"]);
    expect(lines("exit")).toEqual(["You are already on your own laptop."]);
  });

  test("whoami explains the two usernames", () => {
    expect(lines("whoami")).toEqual(["player"]);
    expect(whys("whoami")?.[0]).toBe(
      "On your laptop you are **player**. On the tower your username is **asha**. The two can be different.",
    );
  });

  test("clear empties the terminal", () => {
    expect(runBuiltin("clear", fresh)).toEqual([{ kind: "clear" }]);
  });

  test("telnet is stopped and explained", () => {
    expect(lines("telnet tower.ssh.site")?.[0]).toContain("stopped by the game");
    expect(whys("telnet tower.ssh.site")?.[0]).toMatch(/^\*\*Telnet\*\* did .* plain text/);
  });

  test("empty input does nothing", () => {
    expect(runBuiltin("  ", fresh)).toEqual([]);
  });

  test.each(["ssh asha@tower.ssh.site", "ssh-keygen", "hello", "constructor"])(
    "%s is left to the level",
    (input) => expect(runBuiltin(input, fresh)).toBeNull(),
  );
});

describe("ls", () => {
  test.each<[string, World, string]>([
    ["ls", full, "letter.txt"],
    ["ls -la ~", full, "letter.txt"],
    ["ls ~/.ssh", fresh, "(empty)"],
    ["ls ~/.ssh", known, "known_hosts"],
    ["ls ~/.ssh", { ...fresh, knownHost: "fake" }, "known_hosts"],
    ["ls ~/.ssh", { ...fresh, hasKeyPair: true }, "id_ed25519  id_ed25519.pub"],
    ["ls -a .ssh/", full, "known_hosts  id_ed25519  id_ed25519.pub"],
    ["ls /home/player/.ssh", known, "known_hosts"],
    ["ls ~/.ssh/known_hosts", known, "/home/player/.ssh/known_hosts"],
    ["ls photos", full, "ls: cannot access 'photos': No such file or directory"],
  ])("%s", (input, world, expected) => {
    expect(lines(input, world)).toEqual([expected]);
  });
});

describe("cat", () => {
  test("the letter has the fingerprint but never the password", () => {
    const text = lines("cat letter.txt")?.join("\n");
    expect(text).toContain(REAL_FINGERPRINT);
    expect(text).not.toContain(PASSWORD);
  });

  test.each(["known_hosts", "id_ed25519", "id_ed25519.pub"])(
    "%s is missing until it exists",
    (file) => {
      expect(lines(`cat ~/.ssh/${file}`)).toEqual([
        `cat: /home/player/.ssh/${file}: No such file or directory`,
      ]);
      expect(lines(`cat ~/.ssh/${file}`, full)?.[0]).not.toContain("No such file");
    },
  );

  test("the private key stays hidden and comes with a warning", () => {
    expect(lines("cat ~/.ssh/id_ed25519", full)).toEqual([
      "-----BEGIN OPENSSH PRIVATE KEY-----",
      "(hidden)",
    ]);
    expect(whys("cat ~/.ssh/id_ed25519", full)?.[0]).toContain("your **private key**.");
    expect(whys("cat ~/.ssh/id_ed25519.pub", full)).toEqual([]);
  });

  test("a file named without its folder gets a hint", () => {
    expect(lines("cat known_hosts", known)).toEqual([
      "cat: known_hosts: No such file or directory",
    ]);
    expect(whys("cat known_hosts", known)?.[0]).toContain("~/.ssh/known_hosts");
  });

  test("a folder, and no file at all", () => {
    expect(lines("cat ~/.ssh")).toEqual(["cat: /home/player/.ssh: Is a directory"]);
    expect(whys("cat")?.[0]).toContain("file name");
  });
});

describe("copying keys", () => {
  test.each([
    "scp ~/.ssh/id_ed25519 asha@tower.ssh.site:",
    "rsync ~/.ssh/id_ed25519 asha@tower.ssh.site:",
    "sftp -i ~/.ssh/id_ed25519 asha@tower.ssh.site",
    "scp ~/.ssh/id_ed25519.pub ~/.ssh/id_ed25519 asha@tower.ssh.site:",
    "scp ~/.ssh/id_ed25519* asha@tower.ssh.site:",
  ])("%s is blocked", (input) => {
    expect(lines(input, full)).toEqual([
      "Stopped by the game: that is your private key.",
    ]);
    expect(whys(input, full)?.[0]).toContain(
      "never leaves your laptop. Send the **public** half",
    );
  });

  test.each(["scp", "rsync", "sftp"])("%s with the public key is not blocked", (tool) => {
    expect(runBuiltin(`${tool} ~/.ssh/id_ed25519.pub asha@tower.ssh.site:`, full)).toBeNull();
  });
});
