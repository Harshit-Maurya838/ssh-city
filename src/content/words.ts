import { ARCHIVE, HOST, LAPTOP_USER, REAL_FINGERPRINT, USER } from "../sim/facts";
import type { LevelId } from "../sim/types";

export type Word = {
  slug: string;
  term: string;
  meaning: string;
  level: LevelId;
  /** `code` is shown on its own line, above the text. */
  example: { code?: string; text: string };
  /** Slugs of other words. */
  related: string[];
};

/** Every ed25519 public key starts like this. */
const PUBLIC_KEY = "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI…";

/** The SSH words each level teaches, in the order they are shown. */
export const words: Word[] = [
  {
    slug: "ssh",
    term: "SSH",
    meaning: "A safe way to control another computer from your terminal. Short for Secure Shell.",
    level: 1,
    example: {
      code: `ssh ${USER}@${HOST}`,
      text: "Type this on your laptop and log in. The commands you type next run on the server, until you type exit.",
    },
    related: ["server", "user-host", "encryption"],
  },
  {
    slug: "server",
    term: "Server",
    meaning: "A computer that stays on and waits for others to connect.",
    level: 1,
    example: {
      code: HOST,
      text: "The tower is a server, and this is its name. A real one can be a rented computer in a data centre or an old laptop at home.",
    },
    related: ["ssh", "sshd", "user-host"],
  },
  {
    slug: "user-host",
    term: "user@host",
    meaning: "Who you are on that server, then which server. In asha@tower.ssh.site, asha is only a username.",
    level: 1,
    example: {
      code: `${USER}@${HOST}`,
      text: "Read it as “asha at the tower”. If you leave out the name and the @, SSH uses your username from the laptop.",
    },
    related: ["ssh", "server"],
  },
  {
    slug: "port-22",
    term: "Port 22",
    meaning: "The door SSH uses. Websites use doors 80 and 443.",
    level: 1,
    example: {
      code: `ssh -p 2222 ${USER}@${HOST}`,
      text: "You only need -p when a server uses a different door, here 2222. Without it, SSH knocks on door 22.",
    },
    related: ["sshd", "server"],
  },
  {
    slug: "sshd",
    term: "sshd",
    meaning: "The program on the server that answers the door.",
    level: 1,
    example: {
      code: "/etc/ssh/sshd_config",
      text: "This file on the server holds the settings of sshd. You run ssh on your laptop, and sshd answers on the server. The d is short for daemon, a program that runs in the background.",
    },
    related: ["server", "port-22", "host-key"],
  },
  {
    slug: "fingerprint",
    term: "Fingerprint",
    meaning: "A short code for the server’s own key, used to check that you reached the right one.",
    level: 1,
    example: {
      code: REAL_FINGERPRINT,
      text: "On your first visit, SSH shows a code like this. Get the real one from the owner of the server in another way, such as a phone call. Type yes only if every character matches.",
    },
    related: ["host-key", "known-hosts", "man-in-the-middle"],
  },
  {
    slug: "known-hosts",
    term: "known_hosts",
    meaning: "The file on your laptop that remembers servers you have accepted.",
    level: 1,
    example: {
      code: `${HOST} ${PUBLIC_KEY}`,
      text: "One line in the file ~/.ssh/known_hosts: the server’s name, the type of key and the start of its public key. Some computers scramble the name, so you may not be able to read it.",
    },
    related: ["host-key", "fingerprint", "ssh-keygen-r"],
  },
  {
    slug: "encryption",
    term: "Encryption",
    meaning: "Scrambling data so only the two ends can read it.",
    level: 1,
    example: {
      text: "You use SSH on the Wi-Fi in a café. Someone who listens can see that you are connected to a server, but not your password, your commands or the answers.",
    },
    related: ["ssh", "man-in-the-middle"],
  },
  {
    slug: "host-key",
    term: "Host key",
    meaning: "The server’s own key. Its fingerprint should stay the same on every visit.",
    level: 2,
    example: {
      code: "ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub",
      text: "An admin can run this on the server to see the fingerprint of its host key. Then they can send it to you, and you can compare.",
    },
    related: ["fingerprint", "known-hosts", "man-in-the-middle"],
  },
  {
    slug: "man-in-the-middle",
    term: "Man in the middle",
    meaning: "Someone who pretends to be the server so you hand over your password.",
    level: 2,
    example: {
      code: "WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!",
      text: "SSH shows this when the server’s key is not the one your laptop saved. It can be an attack, or the server was just reinstalled. Stop and ask the admin before you connect.",
    },
    related: ["host-key", "fingerprint", "ssh-keygen-r"],
  },
  {
    slug: "ssh-keygen-r",
    term: "ssh-keygen -R",
    meaning: "Makes your laptop forget a server. Use it only after someone you trust confirms the change.",
    level: 2,
    example: {
      code: `ssh-keygen -R ${HOST}`,
      text: "The admin tells you that the server was reinstalled and gives you its new fingerprint. Run this, connect again and compare the fingerprint before you type yes.",
    },
    related: ["known-hosts", "host-key", "man-in-the-middle"],
  },
  {
    slug: "private-key",
    term: "Private key",
    meaning: "The half that stays on your laptop. Never send it to anyone.",
    level: 3,
    example: {
      code: `/home/${LAPTOP_USER}/.ssh/id_ed25519`,
      text: "ssh-keygen saves an ed25519 private key here on your laptop. If someone asks you for a key, never send this file. Send the one that ends in .pub.",
    },
    related: ["public-key", "passphrase", "signature"],
  },
  {
    slug: "public-key",
    term: "Public key",
    meaning: "The half you can put on any server. It can check your signature but can’t copy it.",
    level: 3,
    example: {
      code: `${PUBLIC_KEY} ${LAPTOP_USER}@laptop`,
      text: "This is what a public key looks like, with the middle cut out. It is one line in a file that ends in .pub. The last part is only a note that says where the key was made.",
    },
    related: ["private-key", "authorized-keys", "signature"],
  },
  {
    slug: "authorized-keys",
    term: "authorized_keys",
    meaning: "The file on the server that lists which public keys may log in.",
    level: 3,
    example: {
      code: `ssh-copy-id ${USER}@${HOST}`,
      text: "This adds your public key to the file ~/.ssh/authorized_keys on the server. The file has one key on each line. Delete a line, and that key can’t log in any more.",
    },
    related: ["public-key", "private-key"],
  },
  {
    slug: "signature",
    term: "Signature",
    meaning: "Proof made with the private key. The server checks it with the public key.",
    level: 3,
    example: {
      code: `Authenticated to ${HOST} ([203.0.113.7]:22) using "publickey".`,
      text: "Add -v to your ssh command to see a line like this. It means that the server checked your signature and let you in. A signature works for one connection only, so nobody can use it again.",
    },
    related: ["private-key", "public-key", "authorized-keys"],
  },
  {
    slug: "passphrase",
    term: "Passphrase",
    meaning: "An extra password that locks the private key file, in case your laptop is stolen.",
    level: 3,
    example: {
      code: "ssh-keygen -p -f ~/.ssh/id_ed25519",
      text: "This adds or changes the passphrase of a key you already have. You type the passphrase on your laptop, and it is never sent to the server.",
    },
    related: ["private-key"],
  },
  {
    slug: "local-port-forwarding",
    term: "Local port forwarding",
    meaning: "A door on your laptop that leads through SSH to a place the server can reach.",
    level: 4,
    example: {
      code: `ssh -L 8080:${ARCHIVE}:80 ${USER}@${HOST}`,
      text: "8080 is the door on your laptop. The server looks up archive.internal and connects to its door 80. This works only while the SSH session is open.",
    },
    related: ["localhost", "internal-host", "encryption"],
  },
  {
    slug: "localhost",
    term: "localhost",
    meaning: "The name a computer uses for itself.",
    level: 4,
    example: {
      code: "curl http://localhost:8080",
      text: "On your laptop, localhost is the laptop. In the middle of -L 8080:localhost:80, it means the server, because the server looks it up.",
    },
    related: ["local-port-forwarding", "internal-host"],
  },
  {
    slug: "internal-host",
    term: "Internal host",
    meaning: "A computer you can reach only from inside its own network.",
    level: 4,
    example: {
      code: ARCHIVE,
      text: "Your laptop can’t find this name, but the tower can. Companies often keep databases and admin pages on computers like this.",
    },
    related: ["local-port-forwarding", "server"],
  },
];
