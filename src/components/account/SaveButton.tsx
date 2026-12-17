"use client";

// Save / unsave a food or place (US-017). Guests are sent to sign in and
// brought back to this page afterwards.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { setFavoriteAction } from "@/app/account/favorite-actions";

type Props = { type: "food" | "restaurant"; itemId: number; initialSaved: boolean; signedIn: boolean; name: string };

export function SaveButton({ type, itemId, initialSaved, signedIn, name }: Props) {
  const path = usePathname();
  const [saved, setSaved] = useState(initialSaved);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const signInHref = `/account/sign-in?next=${encodeURIComponent(path)}`;

  if (!signedIn) {
    return (
      <Link href={signInHref} className="btn btn-sm save-btn" aria-label={`Sign in to save ${name}`}>
        <span aria-hidden>☆</span> Save
      </Link>
    );
  }

  const toggle = () =>
    start(async () => {
      setError(null);
      const next = !saved;
      const res = await setFavoriteAction(type, itemId, next);
      if (res.ok) setSaved(res.saved);
      else if (res.signIn) window.location.href = signInHref; // session ended meanwhile
      else setError(res.error);
    });

  return (
    <span className="save-wrap">
      <button
        type="button"
        className={`btn btn-sm save-btn ${saved ? "saved" : ""}`}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${name} from favorites` : `Save ${name} to favorites`}
        onClick={toggle}
        disabled={pending}
      >
        <span aria-hidden>{saved ? "★" : "☆"}</span> {saved ? "Saved" : "Save"}
      </button>
      {error && (
        <span className="small" role="alert" style={{ color: "var(--danger)" }}>
          {error}
        </span>
      )}
    </span>
  );
}
