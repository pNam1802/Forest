import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, isValidEmail, normalizeEmail, passwordProblem, safeNext, verifyPassword } from "./password";

describe("password hashing (US-021)", () => {
  it("verifies the right password and rejects a wrong one", async () => {
    const h = await hashPassword("correct horse");
    assert.match(h, /^scrypt\$16384\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    assert.equal(await verifyPassword("correct horse", h), true);
    assert.equal(await verifyPassword("correct horsE", h), false);
  });
  it("salts every hash", async () => {
    assert.notEqual(await hashPassword("same password"), await hashPassword("same password"));
  });
  it("rejects malformed stored values", async () => {
    assert.equal(await verifyPassword("x", "plain-text"), false);
  });
});

describe("account input (BR-059)", () => {
  it("normalizes and validates email", () => {
    assert.equal(normalizeEmail("  Lan@Example.COM "), "lan@example.com");
    assert.equal(isValidEmail("lan@example.com"), true);
    for (const bad of ["", "lan", "lan@", "@example.com", "lan@example", "la n@example.com"]) {
      assert.equal(isValidEmail(bad), false, bad);
    }
  });
  it("checks password length and that it is not the email", () => {
    assert.match(passwordProblem("short")!, /at least 8/);
    assert.match(passwordProblem("x".repeat(201))!, /at most/);
    assert.match(passwordProblem("lan@example.com", "lan@example.com")!, /email/);
    assert.equal(passwordProblem("a long enough one"), null);
  });
});

describe("safeNext", () => {
  it("allows same-site paths only", () => {
    assert.equal(safeNext("/foods/pho-bo"), "/foods/pho-bo");
    assert.equal(safeNext("https://evil.example"), "/account");
    assert.equal(safeNext("//evil.example"), "/account");
    assert.equal(safeNext("/\\evil.example"), "/account");
    assert.equal(safeNext(undefined), "/account");
  });
});
