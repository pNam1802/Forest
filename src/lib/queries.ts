// Read queries for the public app.

import "server-only";
import { getDb } from "./db";
import { config } from "./config";
import { boundingBox, distanceKm, type LatLng } from "./geo";
import { normalizeSearch } from "./text";
import { effectiveStatus, isPubliclyVisible, publicLabel, type LinkStatus } from "./verification";
import { activeFactors, distanceScore, recommendationScore, type FactorScores } from "./score";
import { formatPrice, isPriceStale } from "./price";
import { budgetFit, budgetScore, summarizeBudget, type BudgetPrice, type PriceInput } from "./budget";

export type Category = { id: number; slug: string; name: string; emoji: string; foodCount: number };
export type Food = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  categoryId: number;
  categorySlug: string;
  categoryName: string;
  categoryEmoji: string;
};

const FOOD_SELECT = `
  SELECT f.id, f.name, f.slug, f.description, f.image_url AS imageUrl, f.category_id AS categoryId,
         c.slug AS categorySlug, c.name AS categoryName, c.emoji AS categoryEmoji
  FROM foods f JOIN categories c ON c.id = f.category_id`;

export function listCategories(): Category[] {
  return getDb()
    .prepare(
      `SELECT c.id, c.slug, c.name, c.emoji,
              (SELECT COUNT(*) FROM foods f WHERE f.category_id = c.id AND f.active = 1) AS foodCount
       FROM categories c ORDER BY c.sort_order, c.name`,
    )
    .all() as Category[];
}

export function getCategory(slug: string): Category | null {
  return (listCategories().find((c) => c.slug === slug) ?? null) as Category | null;
}

/**
 * Food search (BR-008): case- and diacritic-insensitive, partial matching.
 * Ranking: exact name, then name prefix, then word prefix, then substring.
 */
export function searchFoods(opts: { q?: string; categorySlug?: string } = {}): Food[] {
  const q = normalizeSearch(opts.q ?? "");
  const params: (string | number)[] = [];
  let where = "WHERE f.active = 1";
  if (opts.categorySlug) {
    where += " AND c.slug = ?";
    params.push(opts.categorySlug);
  }
  if (q) {
    where += " AND (' ' || f.name_search) LIKE ?";
    params.push(`%${q}%`);
  }
  const rows = getDb().prepare(`${FOOD_SELECT} ${where} ORDER BY c.sort_order, f.name`).all(...params) as Food[];
  if (!q) return rows;
  const rank = (f: Food) => {
    const n = normalizeSearch(f.name);
    if (n === q) return 0;
    if (n.startsWith(q)) return 1;
    if (` ${n}`.includes(` ${q}`)) return 2;
    return 3;
  };
  return rows.map((f) => [rank(f), f] as const).sort((a, b) => a[0] - b[0]).map(([, f]) => f);
}

export function getFoodBySlug(slug: string): Food | null {
  return (getDb().prepare(`${FOOD_SELECT} WHERE f.slug = ? AND f.active = 1`).get(slug) as Food | undefined) ?? null;
}

/** Eligible foods for the random picker (BR-031, BR-032): active, unique, filtered. */
export function randomPickerPool(categorySlug?: string): Food[] {
  return searchFoods({ categorySlug });
}

// ---------------------------------------------------------------------------
// Restaurants

export type Match = {
  status: LinkStatus;
  label: string;
  foods: string[];
  price: { label: string; estimated: boolean; stale: boolean } | null;
};

export type RestaurantResult = {
  id: number;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  amenity: string | null;
  cuisine: string | null;
  openingHours: string | null;
  distanceKm: number;
  match: Match | null;
  /** With a budget: the best dish price within it at this place. */
  budgetPrice: (BudgetPrice & { foodName: string }) | null;
  score: number;
  reasons: string[];
};

export type RestaurantSearch = {
  center: LatLng;
  radiusKm: number;
  foodSlug?: string;
  categorySlug?: string;
  type?: string;
  sort?: "relevance" | "distance";
  /** Maximum dish price in the app currency (US-011). */
  budget?: number;
};

/** Places left out by the budget filter, so the UI can say so (US-011). */
export type BudgetHidden = { noPrice: number; overBudget: number };

type RestaurantRow = {
  id: number;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  amenity: string | null;
  cuisine: string | null;
  opening_hours: string | null;
};

type LinkRow = {
  restaurant_id: number;
  food_name: string;
  status: LinkStatus;
  last_checked_at: string | null;
  price_amount: number | null;
  price_currency: string | null;
  price_verification: "verified" | "estimated" | null;
  price_updated_at: string | null;
};

function toPriceInput(l: LinkRow): PriceInput & { foodName: string } {
  return {
    amount: l.price_amount,
    currency: l.price_currency,
    verification: l.price_verification,
    updatedAt: l.price_updated_at,
    linkVerified: l.status === "verified",
    foodName: l.food_name,
  };
}

const STATUS_RANK: Record<LinkStatus, number> = { verified: 0, expired: 1, unverified: 2, rejected: 3 };
const CONTEXT_SCORE: Record<LinkStatus, number> = { verified: 100, expired: 40, unverified: 40, rejected: 0 };

export const PLACE_TYPES: Record<string, string> = {
  restaurant: "Restaurant",
  fast_food: "Fast food",
  cafe: "Café",
  food_court: "Food court",
  ice_cream: "Ice cream",
  bar: "Bar",
  pub: "Pub",
};

export function findRestaurants(s: RestaurantSearch): {
  results: RestaurantResult[];
  total: number;
  filteredByFood: boolean;
  budgetHidden: BudgetHidden | null;
} {
  const db = getDb();
  const radiusKm = Math.min(Math.max(s.radiusKm, 0.1), config.search.maxRadiusKm);
  const box = boundingBox(s.center, radiusKm);

  const params: (string | number)[] = [box.minLat, box.maxLat, box.minLng, box.maxLng];
  let typeClause = "";
  if (s.type && PLACE_TYPES[s.type]) {
    typeClause = " AND amenity = ?";
    params.push(s.type);
  }
  const rows = db
    .prepare(
      `SELECT id, name, address, lat, lng, amenity, cuisine, opening_hours FROM restaurants
       WHERE status = 'active' AND lat IS NOT NULL AND lng IS NOT NULL
         AND lat BETWEEN ? AND ? AND lng BETWEEN ? AND ?${typeClause}`,
    )
    .all(...params) as RestaurantRow[];

  // Restaurant-food links for the selected food or category. With only a
  // budget, every food's links in the area are needed to find dish prices.
  const byFood = !!(s.foodSlug || s.categorySlug);
  let linksByRestaurant: Map<number, LinkRow[]> | null = null;
  if (byFood || s.budget) {
    const where = s.foodSlug ? "AND f.slug = ?" : s.categorySlug ? "AND c.slug = ?" : "";
    const linkParams: (string | number)[] = [box.minLat, box.maxLat, box.minLng, box.maxLng];
    if (byFood) linkParams.push((s.foodSlug ?? s.categorySlug) as string);
    const links = db
      .prepare(
        `SELECT rf.restaurant_id, f.name AS food_name, rf.status, rf.last_checked_at,
                rf.price_amount, rf.price_currency, rf.price_verification, rf.price_updated_at
         FROM restaurant_foods rf
         JOIN restaurants r ON r.id = rf.restaurant_id
         JOIN foods f ON f.id = rf.food_id AND f.active = 1
         JOIN categories c ON c.id = f.category_id
         WHERE rf.status != 'rejected'
           AND r.lat BETWEEN ? AND ? AND r.lng BETWEEN ? AND ? ${where}`,
      )
      .all(...linkParams) as LinkRow[];
    linksByRestaurant = new Map();
    for (const l of links) {
      const list = linksByRestaurant.get(l.restaurant_id) ?? [];
      list.push({ ...l, status: effectiveStatus(l.status, l.last_checked_at) });
      linksByRestaurant.set(l.restaurant_id, list);
    }
  }
  const budgetHidden: BudgetHidden | null = s.budget ? { noPrice: 0, overBudget: 0 } : null;

  const draft: (Omit<RestaurantResult, "score"> & { factors: FactorScores })[] = [];
  for (const r of rows) {
    const d = distanceKm(s.center, r);
    if (d > radiusKm) continue;
    let match: Match | null = null;
    const factors: FactorScores = { distance: distanceScore(d, radiusKm) };
    const reasons: string[] = [];
    const links = (linksByRestaurant?.get(r.id) ?? []).filter((l) => isPubliclyVisible(l.status));
    if (byFood && links.length === 0) continue; // only restaurants linked to the food/category
    let budgetPrice: RestaurantResult["budgetPrice"] = null;
    if (s.budget) {
      // US-011: only places with a known dish price within the budget.
      const summary = summarizeBudget(links.map(toPriceInput), s.budget);
      if (!summary.best) {
        budgetHidden![summary.fit === "over" ? "overBudget" : "noPrice"]++;
        continue;
      }
      const { item, ...price } = summary.best;
      budgetPrice = { ...price, foodName: item.foodName };
      factors.budget = budgetScore(price.reliability);
      reasons.push(price.reliability === "verified" ? "Within your budget" : "May be within your budget");
    }
    if (byFood) {
      links.sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status]);
      const best = links[0];
      const priced = links.find((l) => l.price_amount && l.status === best.status);
      match = {
        status: best.status,
        label: publicLabel(best.status) ?? "",
        foods: [...new Set(links.map((l) => l.food_name))],
        price:
          priced && priced.price_amount
            ? {
                label: formatPrice(priced.price_amount, priced.price_currency ?? config.prices.currency),
                estimated: priced.price_verification !== "verified",
                stale: isPriceStale(priced.price_updated_at),
              }
            : null,
      };
      factors.searchContext = CONTEXT_SCORE[best.status];
      if (best.status === "verified") reasons.push("Verified restaurant-food match");
    }
    if (d <= 0.5) reasons.unshift("Near your location");
    draft.push({
      id: r.id,
      name: r.name,
      address: r.address,
      lat: r.lat,
      lng: r.lng,
      amenity: r.amenity,
      cuisine: r.cuisine,
      openingHours: r.opening_hours,
      distanceKm: d,
      match,
      budgetPrice,
      reasons,
      factors,
    });
  }

  const factors = activeFactors(draft.map((d) => d.factors));
  const results: RestaurantResult[] = draft.map(({ factors: f, ...rest }) => ({
    ...rest,
    score: recommendationScore(f, factors),
  }));

  results.sort((a, b) => {
    // BR-029: verified matches first, unverified listed after.
    const ga = a.match ? STATUS_RANK[a.match.status] === 0 ? 0 : 1 : 0;
    const gb = b.match ? STATUS_RANK[b.match.status] === 0 ? 0 : 1 : 0;
    if (ga !== gb) return ga - gb;
    if (s.sort === "distance") return a.distanceKm - b.distanceKm;
    return b.score - a.score || a.distanceKm - b.distanceKm;
  });

  return {
    results: results.slice(0, config.search.resultLimit),
    total: results.length,
    filteredByFood: byFood,
    budgetHidden,
  };
}

export type RestaurantDetail = RestaurantRow & {
  phone: string | null;
  website: string | null;
  status: string;
  source: string;
  provider_type: string;
  provider_id: string;
  updated_at: string;
  foods: {
    slug: string;
    name: string;
    status: LinkStatus;
    label: string;
    price: { label: string; estimated: boolean; stale: boolean } | null;
  }[];
};

export function getRestaurant(id: number): RestaurantDetail | null {
  const db = getDb();
  const r = db
    .prepare(
      `SELECT id, name, address, lat, lng, amenity, cuisine, opening_hours, phone, website, status, source,
              provider_type, provider_id, updated_at
       FROM restaurants WHERE id = ? AND status != 'inactive'`,
    )
    .get(id) as Omit<RestaurantDetail, "foods"> | undefined;
  if (!r) return null;
  const links = db
    .prepare(
      `SELECT f.slug, f.name, rf.status, rf.last_checked_at, rf.price_amount, rf.price_currency,
              rf.price_verification, rf.price_updated_at
       FROM restaurant_foods rf JOIN foods f ON f.id = rf.food_id AND f.active = 1
       WHERE rf.restaurant_id = ? AND rf.status != 'rejected'`,
    )
    .all(id) as (LinkRow & { slug: string; name: string })[];
  const foods = links
    .map((l) => {
      const status = effectiveStatus(l.status, l.last_checked_at);
      return {
        slug: l.slug,
        name: l.name,
        status,
        label: publicLabel(status) ?? "",
        price: l.price_amount
          ? {
              label: formatPrice(l.price_amount, l.price_currency ?? config.prices.currency),
              estimated: l.price_verification !== "verified",
              stale: isPriceStale(l.price_updated_at),
            }
          : null,
      };
    })
    .filter((f) => isPubliclyVisible(f.status))
    .sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || a.name.localeCompare(b.name, "vi"));
  return { ...r, foods };
}

// ---------------------------------------------------------------------------
// Budget for foods (US-010, BR-021)

export type FoodBudget = BudgetPrice & { placeCount: number };

/**
 * For each food, the best dish price within `budget` at eligible places in
 * the area: link not rejected, restaurant active and within the radius.
 * Foods whose known prices are all above the budget are listed in `overBudget`;
 * foods with no known price in the area appear in neither.
 */
export function foodBudgetsInArea(
  budget: number,
  center: LatLng,
  radiusKm: number,
): { within: Map<number, FoodBudget>; overBudget: Set<number> } {
  const box = boundingBox(center, radiusKm);
  const rows = getDb()
    .prepare(
      `SELECT rf.food_id, rf.restaurant_id, r.lat, r.lng, f.name AS food_name, rf.status, rf.last_checked_at,
              rf.price_amount, rf.price_currency, rf.price_verification, rf.price_updated_at
       FROM restaurant_foods rf
       JOIN restaurants r ON r.id = rf.restaurant_id AND r.status = 'active' AND r.lat IS NOT NULL AND r.lng IS NOT NULL
       JOIN foods f ON f.id = rf.food_id AND f.active = 1
       WHERE rf.status != 'rejected' AND rf.price_amount IS NOT NULL
         AND r.lat BETWEEN ? AND ? AND r.lng BETWEEN ? AND ?`,
    )
    .all(box.minLat, box.maxLat, box.minLng, box.maxLng) as (LinkRow & { food_id: number; lat: number; lng: number })[];

  const byFood = new Map<number, (PriceInput & { foodName: string; restaurantId: number })[]>();
  for (const row of rows) {
    if (distanceKm(center, row) > radiusKm) continue;
    const status = effectiveStatus(row.status, row.last_checked_at);
    if (!isPubliclyVisible(status)) continue;
    const list = byFood.get(row.food_id) ?? [];
    list.push({ ...toPriceInput({ ...row, status }), restaurantId: row.restaurant_id });
    byFood.set(row.food_id, list);
  }

  const within = new Map<number, FoodBudget>();
  const overBudget = new Set<number>();
  for (const [foodId, prices] of byFood) {
    const summary = summarizeBudget(prices, budget);
    if (summary.best) {
      const { item: _item, ...best } = summary.best;
      const placeCount = new Set(prices.filter((p) => budgetFit(p, budget) === "within").map((p) => p.restaurantId)).size;
      within.set(foodId, { ...best, placeCount });
    } else if (summary.fit === "over") {
      overBudget.add(foodId);
    }
  }
  return { within, overBudget };
}
