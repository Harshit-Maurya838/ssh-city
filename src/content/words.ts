import type { LevelId } from "../sim/types";

export type Word = {
  slug: string;
  term: string;
  meaning: string;
  level: LevelId;
};

/** The SSH words each level teaches, in the order they are shown. */
export const words: Word[] = [
  {
    slug: "ssh",
    term: "SSH",
    meaning: "A safe way to control another computer from your terminal. Short for Secure Shell.",
    level: 1,
  },
  {
    slug: "server",
    term: "Server",
    meaning: "A computer that stays on and waits for others to connect.",
    level: 1,
  },
  {
    slug: "user-host",
    term: "user@host",
    meaning: "Who you are on that server, then which server. In asha@tower.ssh.site, asha is only a username.",
    level: 1,
  },
  {
    slug: "port-22",
    term: "Port 22",
    meaning: "The door SSH uses. Websites use doors 80 and 443.",
    level: 1,
  },
  {
    slug: "sshd",
    term: "sshd",
    meaning: "The program on the server that answers the door.",
    level: 1,
  },
  {
    slug: "fingerprint",
    term: "Fingerprint",
    meaning: "A short code for the server’s own key, used to check that you reached the right one.",
    level: 1,
  },
  {
    slug: "known-hosts",
    term: "known_hosts",
    meaning: "The file on your laptop that remembers servers you have accepted.",
    level: 1,
  },
  {
    slug: "encryption",
    term: "Encryption",
    meaning: "Scrambling data so only the two ends can read it.",
    level: 1,
  },
  {
    slug: "host-key",
    term: "Host key",
    meaning: "The server’s own key. Its fingerprint should stay the same on every visit.",
    level: 2,
  },
  {
    slug: "man-in-the-middle",
    term: "Man in the middle",
    meaning: "Someone who pretends to be the server so you hand over your password.",
    level: 2,
  },
  {
    slug: "ssh-keygen-r",
    term: "ssh-keygen -R",
    meaning: "Makes your laptop forget a server. Use it only after someone you trust confirms the change.",
    level: 2,
  },
  {
    slug: "private-key",
    term: "Private key",
    meaning: "The half that stays on your laptop. Never send it to anyone.",
    level: 3,
  },
  {
    slug: "public-key",
    term: "Public key",
    meaning: "The half you can put on any server. It can check your signature but can’t copy it.",
    level: 3,
  },
  {
    slug: "authorized-keys",
    term: "authorized_keys",
    meaning: "The file on the server that lists which public keys may log in.",
    level: 3,
  },
  {
    slug: "signature",
    term: "Signature",
    meaning: "Proof made with the private key. The server checks it with the public key.",
    level: 3,
  },
  {
    slug: "passphrase",
    term: "Passphrase",
    meaning: "An extra password that locks the private key file, in case your laptop is stolen.",
    level: 3,
  },
];
