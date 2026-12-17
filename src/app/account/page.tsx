import type { Metadata } from "next";
import { requireUser } from "@/lib/user-session";
import { signOutAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your account", robots: { index: false } };

type Props = { searchParams: Promise<{ welcome?: string }> };

export default async function AccountPage({ searchParams }: Props) {
  const user = await requireUser("/account");
  const { welcome } = await searchParams;
  return (
    <div className="stack" style={{ maxWidth: 720 }}>
      {welcome && (
        <div className="notice notice-ok" role="status">
          Your account is ready. Welcome!
        </div>
      )}
      <div className="spread">
        <div>
          <h1>Your account</h1>
          <p className="muted" style={{ margin: 0 }}>
            Signed in as <strong>{user.email}</strong>
          </p>
        </div>
        <form action={signOutAction}>
          <button type="submit" className="btn">
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
