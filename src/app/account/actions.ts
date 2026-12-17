"use server";

// Account server actions (US-021, US-022). Input is validated on the server
// (BR-059) and error messages never reveal whether an email is registered.

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AccountError, authenticate, DuplicateAccountError, registerUser } from "@/lib/users";
import { endSession, startSession } from "@/lib/user-session";
import { normalizeEmail, safeNext } from "@/lib/password";

export type FormState = { error?: string; email?: string };

// Small in-memory limiter per server process, one window per key:
// - failed sign-ins: 5 a minute per email, 20 a minute per IP (people may share an IP)
// - new accounts: 10 an hour per IP
type Limit = { key: string; max: number; windowMs: number };
const attempts = new Map<string, { n: number; until: number }>();

function limited(limits: Limit[]): boolean {
  const now = Date.now();
  return limits.some(({ key, max }) => {
    const a = attempts.get(key);
    return !!a && a.until > now && a.n >= max;
  });
}

function count(limits: Limit[]) {
  const now = Date.now();
  for (const { key, windowMs } of limits) {
    const a = attempts.get(key);
    attempts.set(key, a && a.until > now ? { n: a.n + 1, until: a.until } : { n: 1, until: now + windowMs });
  }
}

async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
}

const MINUTE = 60_000;

const field = (fd: FormData, name: string) => String(fd.get(name) ?? "").slice(0, 300);
const TOO_MANY = "Too many attempts. Wait a minute and try again.";

export async function signInAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = normalizeEmail(field(fd, "email"));
  const password = field(fd, "password");
  const keys: Limit[] = [
    { key: `signin-ip:${await clientIp()}`, max: 20, windowMs: MINUTE },
    { key: `signin:${email}`, max: 5, windowMs: MINUTE },
  ];
  if (limited(keys)) return { error: TOO_MANY, email };
  if (!email || !password) return { error: "Enter your email and password.", email };

  const user = await authenticate(email, password);
  if (!user) {
    count(keys);
    return { error: "Email or password is incorrect.", email };
  }
  await startSession(user.id);
  redirect(safeNext(field(fd, "next")));
}

export async function registerAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = normalizeEmail(field(fd, "email"));
  const password = field(fd, "password");
  const keys: Limit[] = [{ key: `register-ip:${await clientIp()}`, max: 10, windowMs: 60 * MINUTE }];
  if (limited(keys)) return { error: TOO_MANY, email };
  if (password !== field(fd, "confirm")) return { error: "The two passwords do not match.", email };

  try {
    const user = await registerUser(email, password);
    count(keys); // accounts created and duplicate tries count; typos in the form do not
    await startSession(user.id);
  } catch (err) {
    if (err instanceof DuplicateAccountError) count(keys);
    if (err instanceof AccountError) return { error: err.message, email };
    console.error("[account] register", err);
    return { error: "Something went wrong. Please try again.", email };
  }
  redirect(`${safeNext(field(fd, "next"))}${field(fd, "next") ? "" : "?welcome=1"}`);
}

export async function signOutAction() {
  await endSession();
  redirect("/");
}
