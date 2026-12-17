import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/user-session";
import { safeNext } from "@/lib/password";
import { SignInForm } from "@/components/account/AccountForms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

type Props = { searchParams: Promise<{ next?: string }> };

export default async function SignInPage({ searchParams }: Props) {
  const { next } = await searchParams;
  const target = next ? safeNext(next) : undefined;
  if (await getCurrentUser()) redirect(target ?? "/account");
  return (
    <div className="card form-narrow" style={{ margin: "2rem auto" }}>
      <h1 style={{ fontSize: "1.5rem" }}>Sign in</h1>
      {target && <p className="muted">Sign in to save foods and places to your favorites.</p>}
      <SignInForm next={target} />
    </div>
  );
}
