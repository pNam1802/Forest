"use client";

// Restaurant discovery: list + map with location, radius, category and type
// filters (US-004, US-005, US-007, US-009, US-012, US-013).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { config } from "@/lib/config";
import { distanceKm, formatDistance } from "@/lib/geo";
import type { BudgetHidden, Category, RestaurantResult } from "@/lib/queries";
import { budgetLabel } from "@/lib/budget";
import { Map } from "./Map";
import type { MapMarker } from "./MapView";
import { movedEnough } from "@/lib/area";
import { geoStatusMessage, mapLocation, PRESET_PLACES, useLocation, type LocationSource } from "./useLocation";

const SOURCE_LABEL: Record<LocationSource, string> = {
  gps: "Your location",
  manual: "Chosen place",
  map: "Chosen on the map",
  default: "Default area",
};

const PLACE_TYPES: Record<string, string> = {
  restaurant: "Restaurant",
  fast_food: "Fast food",
  cafe: "Café",
  food_court: "Food court",
  ice_cream: "Ice cream",
  bar: "Bar",
  pub: "Pub",
};

type Props = {
  categories: Category[];
  foodSlug?: string;
  foodName?: string;
  /** On a food's own page the food filter cannot be removed. */
  lockFood?: boolean;
  initialCategory?: string;
};

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | {
      kind: "ok";
      results: RestaurantResult[];
      total: number;
      filteredByFood: boolean;
      budgetHidden: BudgetHidden | null;
    };

const NETWORK_ERROR = "Could not reach Food Nearby. Check your internet connection and try again.";

export function RestaurantFinder({ categories, foodSlug, foodName, lockFood = true, initialCategory }: Props) {
  const router = useRouter();
  const { location, lastGps, status, setLocation, requestGps, returnToMyLocation, reset } = useLocation();
  // Where the user has moved the map to, if it is not where we searched.
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(config.search.defaultRadiusKm);
  const [sort, setSort] = useState<"relevance" | "distance">("relevance");
  const [type, setType] = useState("");
  const [budget, setBudget] = useState<number | null>(null);
  const [category, setCategory] = useState(foodSlug ? "" : initialCategory ?? "");
  const [state, setState] = useState<State>({ kind: "loading" });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [view, setView] = useState<"list" | "map">("list");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setState({ kind: "loading" });
    const p = new URLSearchParams({
      lat: String(location.lat),
      lng: String(location.lng),
      radius: String(radiusKm),
      sort,
    });
    if (foodSlug) p.set("food", foodSlug);
    else if (category) p.set("category", category);
    if (type) p.set("type", type);
    if (budget) p.set("budget", String(budget));
    fetch(`/api/restaurants?${p}`, { signal: ctrl.signal })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error ?? "Could not load places.");
        setState({
          kind: "ok",
          results: body.results,
          total: body.total ?? body.results.length,
          filteredByFood: body.filteredByFood,
          budgetHidden: body.budgetHidden ?? null,
        });
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        // fetch() rejects with a TypeError when the network is down.
        const message = err instanceof TypeError ? NETWORK_ERROR : err instanceof Error ? err.message : "Could not load places.";
        setState({ kind: "error", message });
      });
    return () => ctrl.abort();
  }, [location.lat, location.lng, radiusKm, sort, type, category, budget, foodSlug, reload]);

  const results = state.kind === "ok" ? state.results : [];
  const verified = results.filter((r) => r.match?.status === "verified");
  const maybe = results.filter((r) => r.match && r.match.status !== "verified");
  const plain = results.filter((r) => !r.match);

  const markers: MapMarker[] = useMemo(
    () =>
      results.map((r) => ({
        id: r.id,
        lat: r.lat,
        lng: r.lng,
        title: r.name,
        subtitle: `${formatDistance(r.distanceKm)}${r.match ? ` · ${r.match.status === "verified" ? "Verified" : "Not confirmed"}` : ""}`,
        tone: !r.match ? "plain" : r.match.status === "verified" ? "verified" : "maybe",
        href: `/restaurants/${r.id}`,
      })),
    [results],
  );

  const outsideCoverage = distanceKm(location, config.launchArea.center) > config.launchArea.coverageRadiusKm;
  const showSearchArea = !!mapCenter && movedEnough(location, mapCenter, radiusKm);
  const searchArea = (p: { lat: number; lng: number }) => {
    setMapCenter(null);
    setLocation(mapLocation(p));
  };
  const geoMsg = geoStatusMessage(status);
  const nextRadius = config.search.radiusOptionsKm.find((r) => r > radiusKm);
  const activeCategory = categories.find((c) => c.slug === category);

  const clearAll = () => {
    setCategory("");
    setType("");
    setBudget(null);
    setRadiusKm(config.search.defaultRadiusKm);
    setSort("relevance");
    if (foodSlug && !lockFood) router.replace("/restaurants");
  };
  const hasFilters =
    !!category || !!type || !!budget || radiusKm !== config.search.defaultRadiusKm || (!!foodSlug && !lockFood);
  const budgetHidden = state.kind === "ok" ? state.budgetHidden : null;

  return (
    <div>
      <div className="finder-controls card">
        <div className="location-box">
          <div aria-live="polite">
            <div className="small muted">Searching within {formatRadius(radiusKm)} of</div>
            <div className="row" style={{ gap: "0.4rem" }}>
              <strong>
                <span aria-hidden>{location.source === "map" ? "🗺️" : "📍"}</span> {location.label}
              </strong>
              <span className="badge badge-neutral">{SOURCE_LABEL[location.source]}</span>
            </div>
          </div>
          <div className="row">
            {location.source === "gps" ? (
              <button type="button" className="btn btn-sm" onClick={requestGps} disabled={status === "requesting"}>
                {status === "requesting" ? "Locating…" : "Update my location"}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-sm"
                onClick={returnToMyLocation}
                disabled={status === "requesting"}
              >
                {status === "requesting" ? "Locating…" : lastGps ? "Back to my location" : "Use my location"}
              </button>
            )}
            <label htmlFor="preset" className="sr-only">
              Choose a place
            </label>
            <select
              id="preset"
              value=""
              onChange={(e) => {
                const p = PRESET_PLACES[Number(e.target.value)];
                if (p) setLocation(p);
              }}
              style={{ width: "auto" }}
            >
              <option value="">Choose a place…</option>
              {PRESET_PLACES.map((p, i) => (
                <option key={p.label} value={i}>
                  {p.label}
                </option>
              ))}
            </select>
            {location.source !== "default" && (
              <button type="button" className="link-btn small" onClick={reset}>
                Reset
              </button>
            )}
          </div>
        </div>
        <p className="hint" style={{ margin: 0 }}>
          We only use your location to find nearby places, and only after you press “Use my location”. To search
          somewhere else, choose a place, click the map, or move the map and press “Search this area”.
        </p>
        {geoMsg && (
          <div className="notice notice-warn" role="status">
            {geoMsg}
          </div>
        )}
        {outsideCoverage && (
          <div className="notice notice-info" role="status">
            Food Nearby currently covers <strong>{config.launchArea.name}</strong> only. Results outside this area
            will be limited.{" "}
            <button type="button" className="link-btn" onClick={reset}>
              Search Hoàn Kiếm instead
            </button>
          </div>
        )}

        <div className="controls-row">
          <div className="control">
            <label htmlFor="radius">Distance</label>
            <select id="radius" value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))}>
              {config.search.radiusOptionsKm.map((r) => (
                <option key={r} value={r}>
                  Within {formatRadius(r)}
                </option>
              ))}
            </select>
          </div>
          {!foodSlug && (
            <div className="control">
              <label htmlFor="category">Food category</label>
              <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">Any food</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.emoji} {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="control">
            <label htmlFor="type">Type of place</label>
            <select id="type" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Any type</option>
              {Object.entries(PLACE_TYPES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="control">
            <label htmlFor="budget">Dish budget</label>
            <select
              id="budget"
              value={budget ?? ""}
              onChange={(e) => setBudget(e.target.value ? Number(e.target.value) : null)}
              aria-describedby="budget-hint"
            >
              <option value="">Any budget</option>
              {config.budget.optionsVnd.map((v) => (
                <option key={v} value={v}>
                  {budgetLabel(v)}
                </option>
              ))}
            </select>
          </div>
          <div className="control">
            <label htmlFor="sort">Sort by</label>
            <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as "relevance" | "distance")}>
              <option value="relevance">Relevance</option>
              <option value="distance">Nearest</option>
            </select>
          </div>
        </div>

        {budget && (
          <p id="budget-hint" className="hint" style={{ margin: 0 }}>
            Shows places with a known dish price up to {budgetLabel(budget).replace("Up to ", "")}. Places with no price
            information are left out, not assumed to be cheap. Estimated prices are marked.
          </p>
        )}
        {hasFilters && (
          <div className="chips" aria-label="Active filters">
            {foodSlug && !lockFood && (
              <button type="button" className="chip" onClick={() => router.replace("/restaurants")}>
                Dish: {foodName} <span className="chip-x" aria-label="Remove">×</span>
              </button>
            )}
            {activeCategory && (
              <button type="button" className="chip" onClick={() => setCategory("")}>
                {activeCategory.name} <span className="chip-x" aria-label="Remove">×</span>
              </button>
            )}
            {budget && (
              <button type="button" className="chip" onClick={() => setBudget(null)}>
                {budgetLabel(budget)} <span className="chip-x" aria-label="Remove">×</span>
              </button>
            )}
            {type && (
              <button type="button" className="chip" onClick={() => setType("")}>
                {PLACE_TYPES[type]} <span className="chip-x" aria-label="Remove">×</span>
              </button>
            )}
            {radiusKm !== config.search.defaultRadiusKm && (
              <button type="button" className="chip" onClick={() => setRadiusKm(config.search.defaultRadiusKm)}>
                Within {formatRadius(radiusKm)}{" "}
                <span className="chip-x" aria-label="Remove">×</span>
              </button>
            )}
            <button type="button" className="link-btn small" onClick={clearAll}>
              Reset all filters
            </button>
          </div>
        )}
      </div>

      <div className="view-toggle chips" style={{ marginBottom: "0.75rem" }} role="tablist" aria-label="View">
        <button type="button" role="tab" aria-selected={view === "list"} className={`chip ${view === "list" ? "active" : ""}`} onClick={() => setView("list")}>
          List
        </button>
        <button type="button" role="tab" aria-selected={view === "map"} className={`chip ${view === "map" ? "active" : ""}`} onClick={() => setView("map")}>
          Map
        </button>
      </div>

      <div className="finder" data-view={view}>
        <div className="finder-list" aria-live="polite" aria-busy={state.kind === "loading"}>
          {state.kind === "loading" && (
            <>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="skeleton" style={{ height: 76 }} />
              ))}
              <span className="sr-only">Loading places…</span>
            </>
          )}

          {state.kind === "error" && (
            <div className="notice notice-error" role="alert">
              <p>
                <strong>Something went wrong.</strong> {state.message}
              </p>
              <button type="button" className="btn btn-sm" onClick={() => setReload((n) => n + 1)}>
                Try again
              </button>
            </div>
          )}

          {state.kind === "ok" && results.length === 0 && (
            <div className="card empty">
              <div className="empty-icon" aria-hidden>🍽️</div>
              <p>
                <strong>
                  {foodSlug
                    ? `No places found for ${foodName} within ${formatRadius(radiusKm)}.`
                    : "No places match these filters here."}
                </strong>
              </p>
              {budgetHidden && <BudgetHiddenNote hidden={budgetHidden} />}
              <p className="small">Try a larger distance, another place, or different filters.</p>
              <div className="row" style={{ justifyContent: "center" }}>
                {nextRadius && (
                  <button type="button" className="btn btn-sm" onClick={() => setRadiusKm(nextRadius)}>
                    Search within {formatRadius(nextRadius)}
                  </button>
                )}
                {budget && (
                  <button type="button" className="btn btn-sm" onClick={() => setBudget(null)}>
                    Clear budget
                  </button>
                )}
                {hasFilters && (
                  <button type="button" className="btn btn-sm" onClick={clearAll}>
                    Reset filters
                  </button>
                )}
                {foodSlug && (
                  <Link href="/random" className="btn btn-sm">
                    Pick another dish
                  </Link>
                )}
              </div>
            </div>
          )}

          {state.kind === "ok" && results.length > 0 && (
            <>
              <div className="small muted">
                {state.total > results.length
                  ? `Showing the top ${results.length} of ${state.total} places within ${formatRadius(radiusKm)}. Choose a smaller distance or a filter to narrow it down.`
                  : `${results.length} ${results.length === 1 ? "place" : "places"} within ${formatRadius(radiusKm)}`}
              </div>
              {budgetHidden && <BudgetHiddenNote hidden={budgetHidden} />}
              {state.filteredByFood ? (
                <>
                  {verified.length > 0 && <div className="section-label">Verified</div>}
                  {verified.map((r) => (
                    <ResultCard key={r.id} r={r} selected={selectedId === r.id} onSelect={setSelectedId} />
                  ))}
                  {maybe.length > 0 && (
                    <div className="section-label">May serve {foodName ?? activeCategory?.name ?? "this"} (not confirmed)</div>
                  )}
                  {maybe.map((r) => (
                    <ResultCard key={r.id} r={r} selected={selectedId === r.id} onSelect={setSelectedId} />
                  ))}
                  {verified.length === 0 && (
                    <div className="notice notice-info small">
                      None of these places is verified yet. Check with the restaurant before you go.
                    </div>
                  )}
                </>
              ) : (
                plain.map((r) => <ResultCard key={r.id} r={r} selected={selectedId === r.id} onSelect={setSelectedId} />)
              )}
            </>
          )}
        </div>

        <div className="finder-map">
          <Map
            center={location}
            userPoint={location}
            markers={markers}
            selectedId={selectedId}
            onSelect={(id) => {
              setSelectedId(id);
              document.getElementById(`result-${id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }}
            onMapClick={searchArea}
            onUserMove={setMapCenter}
            radiusKm={radiusKm}
            ariaLabel="Map of places. Drag or use the arrow keys to move it, then search this area."
          >
            {showSearchArea && (
              <button type="button" className="btn btn-primary btn-sm map-search-area" onClick={() => searchArea(mapCenter!)}>
                🔍 Search this area
              </button>
            )}
          </Map>
        </div>
      </div>
    </div>
  );
}

function BudgetHiddenNote({ hidden }: { hidden: BudgetHidden }) {
  if (!hidden.noPrice && !hidden.overBudget) return null;
  const parts = [];
  if (hidden.noPrice) parts.push(`${hidden.noPrice} with no price information`);
  if (hidden.overBudget) parts.push(`${hidden.overBudget} above this budget`);
  return (
    <div className="notice notice-info small" role="status">
      Not shown: {parts.join(" and ")}. We only list places whose dish price we know.
    </div>
  );
}

function formatRadius(km: number) {
  return km < 1 ? `${km * 1000} m` : `${km} km`;
}

function ResultCard({ r, selected, onSelect }: { r: RestaurantResult; selected: boolean; onSelect: (id: number) => void }) {
  return (
    <article
      id={`result-${r.id}`}
      className={`card result ${selected ? "selected" : ""}`}
      onClick={() => onSelect(r.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(r.id);
        }
      }}
      tabIndex={0}
      aria-label={`${r.name}, ${formatDistance(r.distanceKm)} away. Show on map.`}
    >
      <div className="spread" style={{ alignItems: "flex-start" }}>
        <h3>
          <Link href={`/restaurants/${r.id}`} onClick={(e) => e.stopPropagation()}>
            {r.name}
          </Link>
        </h3>
        <span className="small muted" style={{ whiteSpace: "nowrap" }}>
          {formatDistance(r.distanceKm)}
        </span>
      </div>
      <div className="result-meta">
        {r.amenity && PLACE_TYPES[r.amenity] && <span>{PLACE_TYPES[r.amenity]}</span>}
        {r.address && <span>· {r.address}</span>}
      </div>
      {r.match && (
        <div className="result-meta">
          {r.match.status === "verified" ? (
            <span className="badge badge-ok">✓ Verified</span>
          ) : (
            <span className="badge badge-warn">Not confirmed</span>
          )}
          {r.match.foods.length > 1 && <span>{r.match.foods.join(", ")}</span>}
          {r.match.price && !r.budgetPrice && (
            <span>
              {r.match.price.label}
              {r.match.price.estimated && " (estimated)"}
              {r.match.price.stale && " · may be outdated"}
            </span>
          )}
        </div>
      )}
      {r.budgetPrice && (
        <div className="result-meta">
          <span className={`badge ${r.budgetPrice.reliability === "verified" ? "badge-ok" : "badge-warn"}`}>
            {r.budgetPrice.label}
          </span>
          <span>
            {r.budgetPrice.foodName} · {r.budgetPrice.note}
          </span>
        </div>
      )}
      {r.reasons.length > 0 && <div className="result-meta">{r.reasons.join(" · ")}</div>}
    </article>
  );
}
