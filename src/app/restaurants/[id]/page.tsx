import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getRestaurant, PLACE_TYPES } from "@/lib/queries";
import { RestaurantMap } from "@/components/RestaurantMap";
import { SaveButton } from "@/components/account/SaveButton";
import { getCurrentUser } from "@/lib/user-session";
import { isFavorite } from "@/lib/favorites";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

function load(idParam: string) {
  const id = Number(idParam);
  return Number.isInteger(id) && id > 0 ? getRestaurant(id) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: load((await params).id)?.name ?? "Place not found" };
}

const STATUS_NOTE: Record<string, string> = {
  temporarily_closed: "OpenStreetMap lists this place as temporarily closed.",
  permanently_closed: "OpenStreetMap lists this place as closed.",
};

export default async function RestaurantDetailPage({ params }: Props) {
  const r = load((await params).id);
  if (!r) notFound();
  const user = await getCurrentUser();

  const hasCoords = r.lat != null && r.lng != null;
  const osmUrl = `https://www.openstreetmap.org/${r.provider_type}/${r.provider_id}`;
  const verified = r.foods.filter((f) => f.status === "verified");
  const maybe = r.foods.filter((f) => f.status !== "verified");
  const unavailable = <span className="muted">Not available</span>;

  return (
    <div className="stack">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/restaurants">Places nearby</Link> › {r.name}
      </nav>

      <div>
        <div className="spread" style={{ alignItems: "flex-start" }}>
          <h1>{r.name}</h1>
          <SaveButton
            type="restaurant"
            itemId={r.id}
            name={r.name}
            signedIn={!!user}
            initialSaved={!!user && isFavorite(user.id, "restaurant", r.id)}
          />
        </div>
        <div className="row muted">
          {r.amenity && PLACE_TYPES[r.amenity] && <span className="badge badge-neutral">{PLACE_TYPES[r.amenity]}</span>}
          {r.cuisine && <span className="small">Cuisine: {r.cuisine.replace(/_/g, " ").replace(/;/g, ", ")}</span>}
        </div>
      </div>

      {STATUS_NOTE[r.status] && <div className="notice notice-warn">{STATUS_NOTE[r.status]} This may be out of date.</div>}

      <div className="detail-grid">
        <section className="card stack" aria-labelledby="info">
          <h2 id="info">Information</h2>
          <dl className="kv">
            <dt>Address</dt>
            <dd>{r.address ?? unavailable}</dd>
            <dt>Opening hours</dt>
            <dd>{r.opening_hours ? <code>{r.opening_hours}</code> : unavailable}</dd>
            <dt>Phone</dt>
            <dd>{r.phone ? <a href={`tel:${r.phone.replace(/\s/g, "")}`}>{r.phone}</a> : unavailable}</dd>
            <dt>Website</dt>
            <dd>
              {r.website && /^https?:\/\//i.test(r.website) ? (
                <a href={r.website} target="_blank" rel="noreferrer nofollow">
                  {r.website.replace(/^https?:\/\//, "")}
                </a>
              ) : (
                unavailable
              )}
            </dd>
            <dt>Rating</dt>
            <dd>{unavailable}</dd>
            <dt>Price</dt>
            <dd>{unavailable}</dd>
          </dl>
          {hasCoords && (
            <div className="row">
              <a
                className="btn btn-primary btn-sm"
                href={`https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lng}`}
                target="_blank"
                rel="noreferrer"
              >
                Directions (Google Maps)
              </a>
              <a
                className="btn btn-sm"
                href={`https://www.openstreetmap.org/directions?route=%3B${r.lat}%2C${r.lng}#map=17/${r.lat}/${r.lng}`}
                target="_blank"
                rel="noreferrer"
              >
                Directions (OpenStreetMap)
              </a>
            </div>
          )}
          <p className="hint" style={{ margin: 0 }}>
            Source:{" "}
            <a href={osmUrl} target="_blank" rel="noreferrer">
              OpenStreetMap
            </a>{" "}
            © OpenStreetMap contributors. Something wrong? You can fix it on OpenStreetMap.
          </p>
        </section>

        <section className="card" aria-label="Map" style={{ padding: 0, overflow: "hidden", minHeight: 320 }}>
          {hasCoords ? (
            <RestaurantMap lat={r.lat} lng={r.lng} name={r.name} />
          ) : (
            <div className="empty">Location not available.</div>
          )}
        </section>
      </div>

      <section className="card stack" aria-labelledby="foods">
        <h2 id="foods">Dishes</h2>
        {r.foods.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            We don&apos;t have dish information for this place yet.
          </p>
        ) : (
          <>
            {verified.length > 0 && (
              <div>
                <div className="section-label">Verified</div>
                <ul className="chips" style={{ listStyle: "none", padding: 0, margin: "0.4rem 0 0" }}>
                  {verified.map((f) => (
                    <li key={f.slug}>
                      <Link href={`/foods/${f.slug}`} className="chip">
                        ✓ {f.name}
                        {f.price && (
                          <span className="muted">
                            {" "}
                            · {f.price.label}
                            {f.price.estimated && " (est.)"}
                            {f.price.stale && " · may be outdated"}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {maybe.length > 0 && (
              <div>
                <div className="section-label">May serve (not confirmed)</div>
                <ul className="chips" style={{ listStyle: "none", padding: 0, margin: "0.4rem 0 0" }}>
                  {maybe.map((f) => (
                    <li key={f.slug}>
                      <Link href={`/foods/${f.slug}`} className="chip" title={f.label}>
                        {f.name}
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="hint">Based on the place&apos;s name or tags. Availability is not confirmed.</p>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
