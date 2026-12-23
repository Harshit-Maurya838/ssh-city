import { describe, expect, test } from "vitest";
import { checkPort, parseTarget, type Tool } from "./parse";

const target = { ok: true, user: "asha", host: "tower.ssh.site", port: 22, userGiven: true };

describe("commands that name the tower", () => {
  test.each<[string, Tool, object]>([
    ["ssh tower.ssh.site", "ssh", { user: "player", userGiven: false }],
    ["ssh asha@tower.ssh.site", "ssh", {}],
    ["  ssh   asha@tower.ssh.site  ", "ssh", {}],
    ["ssh asha@TOWER.ssh.site", "ssh", {}],
    ["ssh -p 22 asha@tower.ssh.site", "ssh", {}],
    ["ssh asha@tower.ssh.site -p 2222", "ssh", { port: 2222 }],
    ["ssh -p2222 asha@tower.ssh.site", "ssh", { port: 2222 }],
    ["ssh -vp 2222 asha@tower.ssh.site", "ssh", { port: 2222 }],
    ["ssh -l asha tower.ssh.site", "ssh", {}],
    ["ssh bob@tower.ssh.site", "ssh", { user: "bob" }],
    ["ssh asha@tower.ssh.site ls -p 2222", "ssh", {}],
    ["ssh-copy-id asha@tower.ssh.site", "ssh-copy-id", {}],
    ["ssh-copy-id -i asha@tower.ssh.site", "ssh-copy-id", {}],
    ["ssh-copy-id -i ~/.ssh/id_ed25519.pub asha@tower.ssh.site", "ssh-copy-id", {}],
    ["ssh-copy-id -i -p 2222 asha@tower.ssh.site", "ssh-copy-id", { port: 2222 }],
  ])("%s", (input, tool, expected) => {
    expect(parseTarget(input, tool)).toEqual({ ...target, ...expected });
  });
});

describe("commands that fail", () => {
  const sshUsage = "usage: ssh [user@]host";
  const copyUsage = "usage: ssh-copy-id [user@]host";
  test.each<[string, Tool, string[], string]>([
    ["ssh", "ssh", [sshUsage], "user@host"],
    ["ssh asha", "ssh", ["ssh: Could not resolve hostname asha: Name or service not known"], "**asha** is a person, not a place"],
    ["ssh asha@tower", "ssh", ["ssh: Could not resolve hostname tower: Name or service not known"], "full address"],
    ["ssh asha @ tower.ssh.site", "ssh", [sshUsage], "no spaces"],
    ["ssh asha@ tower.ssh.site", "ssh", [sshUsage], "no spaces"],
    ["ssh asha @tower.ssh.site", "ssh", [sshUsage], "no spaces"],
    ["ssh -p", "ssh", ["option requires an argument -- p", sshUsage], "needs a value"],
    ["ssh -p abc asha@tower.ssh.site", "ssh", ["Bad port 'abc'"], "1 to 65535"],
    ["ssh -p 70000 asha@tower.ssh.site", "ssh", ["Bad port '70000'"], "1 to 65535"],
    ["ssh -z asha@tower.ssh.site", "ssh", ["unknown option -- z", sshUsage], "no option"],
    ["ssh-copy-id asha@tower", "ssh-copy-id", ["/usr/bin/ssh-copy-id: ERROR: ssh: Could not resolve hostname tower: Name or service not known"], "full address"],
    ["ssh-copy-id -i ~/.ssh/id_ed25519.pub", "ssh-copy-id", [copyUsage], "user@host"],
    ["ssh-copy-id asha@tower.ssh.site -p 2222", "ssh-copy-id", [copyUsage], "comes last"],
    ["hello", "ssh", ["hello: command not found"], "Start with `ssh`"],
    ["ssh-keygen -t ed25519", "ssh", ["ssh-keygen is a real command, but it isn’t what this step needs."], "Start with `ssh`"],
    ["ssh asha@tower.ssh.site", "ssh-copy-id", ["ssh is a real command, but it isn’t what this step needs."], "Start with `ssh-copy-id`"],
  ])("%s", (input, tool, lines, why) => {
    expect(parseTarget(input, tool)).toEqual({ ok: false, lines, why: expect.stringContaining(why) });
  });
});

describe("ports", () => {
  test("22 is right", () => expect(checkPort(22, "ssh")).toBeNull());

  test.each([80, 443])("%i belongs to websites", (port) => {
    expect(checkPort(port, "ssh")).toEqual({
      ok: false,
      lines: ["kex_exchange_identification: Connection closed by remote host"],
      why: expect.stringContaining("for websites. SSH waits behind door **22**."),
    });
  });

  test("any other port is refused", () => {
    expect(checkPort(2222, "ssh")?.lines).toEqual([
      "ssh: connect to host tower.ssh.site port 2222: Connection refused",
    ]);
  });
});
