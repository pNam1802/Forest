import Link from "next/link";
import type { Metadata } from "next";
import { requireUser } from "@/lib/user-session";
import { listFavorites } from "@/lib/favorites";
import { PLACE_TYPES } from "@/lib/queries";
import { SaveButton } from "@/components/account/SaveButton";
import { signOutAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your account", robots: { index: false } };

type Props = { searchParams: Promise<{ welcome?: string }> };

export default async function AccountPage({ searchParams }: Props) {
  // The list comes from the signed-in user's own session, never from the URL (BR-041, BR-058).
  const user = await requireUser("/account");
  const { welcome } = await searchParams;
  const { foods, restaurants } = listFavorites(user.id);
  return (
    <div className="stack" style={{ maxWidth: 760 }}>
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

      <section className="stack" aria-labelledby="saved-foods">
        <h2 id="saved-foods">Saved foods ({foods.length})</h2>
        {foods.length === 0 ? (
          <div className="card empty" style={{ padding: "1.5rem" }}>
            <p style={{ margin: 0 }}>
              No saved foods yet. Open a dish and press <strong>☆ Save</strong>.{" "}
              <Link href="/foods">Browse foods</Link>
            </p>
          </div>
        ) : (
          <ul className="fav-list">
            {foods.map((f) => (
              <li key={f.id} className="card fav-item">
                <Link href={`/foods/${f.slug}`}>
                  <span aria-hidden>{f.categoryEmoji}</span> <strong>{f.name}</strong>{" "}
                  <span className="muted small">· {f.categoryName}</span>
                </Link>
                <SaveButton type="food" itemId={f.id} name={f.name} signedIn initialSaved />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="stack" aria-labelledby="saved-places">
        <h2 id="saved-places">Saved places ({restaurants.length})</h2>
        {restaurants.length === 0 ? (
          <div className="card empty" style={{ padding: "1.5rem" }}>
            <p style={{ margin: 0 }}>
              No saved places yet. Open a place and press <strong>☆ Save</strong>.{" "}
              <Link href="/restaurants">Find places nearby</Link>
            </p>
          </div>
        ) : (
          <ul className="fav-list">
            {restaurants.map((r) => (
              <li key={r.id} className="card fav-item">
                <Link href={`/restaurants/${r.id}`}>
                  <strong>{r.name}</strong>{" "}
                  <span className="muted small">
                    {[r.amenity && PLACE_TYPES[r.amenity], r.address].filter(Boolean).join(" · ")}
                    {r.status !== "active" && " · may be closed"}
                  </span>
                </Link>
                <SaveButton type="restaurant" itemId={r.id} name={r.name} signedIn initialSaved />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
