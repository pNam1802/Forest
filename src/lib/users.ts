// Public user accounts and sessions (US-021, US-022, BR-040, BR-057).
//
// Separate from admin auth (src/lib/auth.ts): different table, different
// cookie, and a user session never grants admin rights (BR-058).
// Sessions live on the server: the cookie holds a random token and the
// database stores only its SHA-256, so signing out really ends the session.

import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { getDb } from "./db";
import { config } from "./config";
import { dummyHash, hashPassword, isValidEmail, normalizeEmail, passwordProblem, verifyPassword } from "./password";

export type User = { id: number; email: string; createdAt: string };

export class AccountError extends Error {}
/** The email already has an account. Same message as other refusals' style; counted by rate limits. */
export class DuplicateAccountError extends AccountError {}

const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function registerUser(emailInput: string, password: string): Promise<User> {
  const email = normalizeEmail(emailInput);
  if (!isValidEmail(email)) throw new AccountError("Enter a valid email address.");
  const problem = passwordProblem(password, email);
  if (problem) throw new AccountError(problem);
  const hash = await hashPassword(password);
  const db = getDb();
  try {
    const row = db
      .prepare("INSERT INTO users (email, password_hash) VALUES (?, ?) RETURNING id, email, created_at AS createdAt")
      .get(email, hash) as User;
    return row;
  } catch (err) {
    if (err instanceof Error && /UNIQUE/i.test(err.message)) {
      // US-021: handle duplicates. Same wording whether or not the password matches.
      throw new DuplicateAccountError("This email cannot be used to create a new account. If it is yours, sign in instead.");
    }
    throw err;
  }
}

/** Returns the user, or null for a wrong email or password (never says which). */
export async function authenticate(emailInput: string, password: string): Promise<User | null> {
  const email = normalizeEmail(emailInput);
  const row = getDb()
    .prepare("SELECT id, email, created_at AS createdAt, password_hash AS hash FROM users WHERE email = ?")
    .get(email) as (User & { hash: string }) | undefined;
  if (!row) {
    await verifyPassword(password, await dummyHash()); // same work as a real check
    return null;
  }
  if (!(await verifyPassword(password, row.hash))) return null;
  return { id: row.id, email: row.email, createdAt: row.createdAt };
}

export function createUserSession(userId: number): { token: string; expires: Date } {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + config.users.sessionDays * 24 * 60 * 60 * 1000);
  const db = getDb();
  db.prepare("DELETE FROM user_sessions WHERE expires_at < ?").run(new Date().toISOString());
  db.prepare("INSERT INTO user_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(
    tokenHash(token),
    userId,
    expires.toISOString(),
  );
  return { token, expires };
}

export function userForSession(token: string | undefined): User | null {
  if (!token || token.length > 100) return null;
  const row = getDb()
    .prepare(
      `SELECT u.id, u.email, u.created_at AS createdAt, s.expires_at AS expiresAt
       FROM user_sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`,
    )
    .get(tokenHash(token)) as (User & { expiresAt: string }) | undefined;
  if (!row || Date.parse(row.expiresAt) <= Date.now()) return null;
  return { id: row.id, email: row.email, createdAt: row.createdAt };
}

export function deleteUserSession(token: string | undefined) {
  if (token) getDb().prepare("DELETE FROM user_sessions WHERE token_hash = ?").run(tokenHash(token));
}
