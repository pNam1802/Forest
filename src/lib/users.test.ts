// Account and session rules, run against a temporary database.
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "fn-users-"));
process.env.DATABASE_PATH = join(dir, "test.db");
type Users = typeof import("./users");
let users: Users;

before(async () => {
  users = await import("./users");
});
after(() => {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    /* Windows may still hold the file */
  }
});

describe("register and sign in (US-021, US-022)", () => {
  it("creates an account with a normalized email and signs in", async () => {
    const u = await users.registerUser("  Lan@Example.com ", "a good password");
    assert.equal(u.email, "lan@example.com");
    const signedIn = await users.authenticate("LAN@example.com", "a good password");
    assert.equal(signedIn?.id, u.id);
  });
  it("gives the same answer for a wrong password and an unknown email", async () => {
    assert.equal(await users.authenticate("lan@example.com", "wrong password"), null);
    assert.equal(await users.authenticate("nobody@example.com", "a good password"), null);
  });
  it("refuses a duplicate account", async () => {
    await assert.rejects(users.registerUser("lan@example.com", "another password"), users.DuplicateAccountError);
  });
  it("validates input on the server", async () => {
    await assert.rejects(users.registerUser("not-an-email", "a good password"), /valid email/);
    await assert.rejects(users.registerUser("new@example.com", "short"), /at least 8/);
  });
  it("never stores the password itself", async () => {
    const { getDb } = await import("./db");
    const row = getDb().prepare("SELECT password_hash FROM users WHERE email = ?").get("lan@example.com") as {
      password_hash: string;
    };
    assert.ok(!row.password_hash.includes("a good password"));
    assert.match(row.password_hash, /^scrypt\$/);
  });
});

describe("sessions (US-022)", () => {
  it("finds the user for a session and forgets it after sign out", async () => {
    const u = (await users.authenticate("lan@example.com", "a good password"))!;
    const { token } = users.createUserSession(u.id);
    assert.equal(users.userForSession(token)?.id, u.id);
    users.deleteUserSession(token);
    assert.equal(users.userForSession(token), null);
  });
  it("rejects unknown and missing tokens", () => {
    assert.equal(users.userForSession("made-up-token"), null);
    assert.equal(users.userForSession(undefined), null);
  });
  it("stores only a hash of the session token", async () => {
    const u = (await users.authenticate("lan@example.com", "a good password"))!;
    const { token } = users.createUserSession(u.id);
    const { getDb } = await import("./db");
    const hit = getDb().prepare("SELECT COUNT(*) AS n FROM user_sessions WHERE token_hash = ?").get(token) as { n: number };
    assert.equal(hit.n, 0);
  });
});
