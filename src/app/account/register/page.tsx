import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/user-session";
import { safeNext } from "@/lib/password";
import { RegisterForm } from "@/components/account/AccountForms";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

type Props = { searchParams: Promise<{ next?: string }> };

export default async function RegisterPage({ searchParams }: Props) {
  const { next } = await searchParams;
  const target = next ? safeNext(next) : undefined;
  if (await getCurrentUser()) redirect(target ?? "/account");
  return (
    <div className="card form-narrow" style={{ margin: "2rem auto" }}>
      <h1 style={{ fontSize: "1.5rem" }}>Create an account</h1>
      <p className="muted">
        An account lets you save foods and places. You can search and browse without one.
      </p>
      <RegisterForm next={target} />
    </div>
  );
}
