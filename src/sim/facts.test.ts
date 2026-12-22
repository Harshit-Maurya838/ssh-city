import { expect, test } from "vitest";
import { FAKE_FINGERPRINT, REAL_FINGERPRINT } from "./facts";

test("fingerprints have the OpenSSH shape: 32 bytes as unpadded base64", () => {
  for (const fingerprint of [REAL_FINGERPRINT, FAKE_FINGERPRINT]) {
    const [name, hash] = fingerprint.split(":");
    expect(name).toBe("SHA256");
    const bytes = Buffer.from(hash, "base64");
    expect(bytes).toHaveLength(32);
    expect(bytes.toString("base64").replace(/=+$/, "")).toBe(hash);
  }
});

test("the copycat's fingerprint looks similar but is different", () => {
  expect(FAKE_FINGERPRINT).not.toBe(REAL_FINGERPRINT);
  expect(FAKE_FINGERPRINT.slice(0, 11)).toBe(REAL_FINGERPRINT.slice(0, 11));
});
