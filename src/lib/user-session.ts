// Reading and writing the public user's session cookie (US-022, BR-057).

import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createUserSession, deleteUserSession, userForSession, type User } from "./users";

const COOKIE = "fn_user";

export async function getCurrentUser(): Promise<User | null> {
  return userForSession((await cookies()).get(COOKIE)?.value);
}

/** For pages and actions that need an account; guests go to sign in and come back. */
export async function requireUser(next: string): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/account/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

export async function startSession(userId: number) {
  const { token, expires } = createUserSession(userId);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function endSession() {
  const jar = await cookies();
  deleteUserSession(jar.get(COOKIE)?.value);
  jar.delete(COOKIE);
}
