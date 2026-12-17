// Budget rules (US-010, US-011, BR-018 to BR-023).
//
// A food has no price of its own: prices belong to restaurant-food links.
// A price only counts toward a budget when it has an amount in the app
// currency. Unknown prices are never treated as affordable (BR-021), and a
// price is only "verified" when both the price and the link are verified.

import { config } from "./config";
import { formatPrice, isPriceStale } from "./price";

export type PriceInput = {
  amount: number | null;
  currency: string | null;
  /** How the price was obtained. Null counts as estimated, never verified. */
  verification: "verified" | "estimated" | null;
  updatedAt: string | null;
  /** Whether the restaurant-food link itself is verified right now. */
  linkVerified: boolean;
};

export type BudgetFit = "within" | "over" | "unknown";

/** Verified and current first, then verified but old, then estimates. */
export type Reliability = "verified" | "verified-stale" | "estimated" | "estimated-stale";
const RELIABILITY_RANK: Record<Reliability, number> = {
  verified: 0,
  "verified-stale": 1,
  estimated: 2,
  "estimated-stale": 3,
};

export function budgetFit(p: PriceInput, budget: number, currency: string = config.prices.currency): BudgetFit {
  if (p.amount == null || !(p.amount > 0) || p.currency !== currency) return "unknown";
  return p.amount <= budget ? "within" : "over";
}

export function reliability(p: PriceInput, now: Date = new Date()): Reliability {
  const verified = p.verification === "verified" && p.linkVerified;
  const stale = isPriceStale(p.updatedAt, now);
  if (verified) return stale ? "verified-stale" : "verified";
  return stale ? "estimated-stale" : "estimated";
}

export type BudgetPrice = {
  amount: number;
  label: string;
  reliability: Reliability;
  /** Plain words for the UI, e.g. "Estimated price, may be out of date". */
  note: string;
};

export function reliabilityNote(r: Reliability): string {
  switch (r) {
    case "verified":
      return "Verified price";
    case "verified-stale":
      return "Verified price, may be out of date";
    case "estimated":
      return "Estimated price, not confirmed";
    case "estimated-stale":
      return "Estimated price, may be out of date";
  }
}

export type BudgetSummary<T> = {
  fit: BudgetFit;
  /** The best price within budget: most reliable first, then cheapest. */
  best: (BudgetPrice & { item: T }) | null;
};

/** Combine every price a restaurant (or food) has into one budget answer. */
export function summarizeBudget<T extends PriceInput>(
  prices: T[],
  budget: number,
  now: Date = new Date(),
  currency: string = config.prices.currency,
): BudgetSummary<T> {
  let fit: BudgetFit = "unknown";
  let best: BudgetSummary<T>["best"] = null;
  for (const p of prices) {
    const f = budgetFit(p, budget, currency);
    if (f === "over" && fit === "unknown") fit = "over";
    if (f !== "within") continue;
    fit = "within";
    const r = reliability(p, now);
    const better =
      !best ||
      RELIABILITY_RANK[r] < RELIABILITY_RANK[best.reliability] ||
      (RELIABILITY_RANK[r] === RELIABILITY_RANK[best.reliability] && p.amount! < best.amount);
    if (better) {
      best = { item: p, amount: p.amount!, label: formatPrice(p.amount!, currency), reliability: r, note: reliabilityNote(r) };
    }
  }
  return { fit, best };
}

/** Score for the recommendation "budget" factor (BR-025): estimates count for less. */
export function budgetScore(r: Reliability): number {
  return { verified: 100, "verified-stale": 75, estimated: 60, "estimated-stale": 40 }[r];
}

export function isBudgetOption(v: number): boolean {
  return (config.budget.optionsVnd as readonly number[]).includes(v);
}

/** "Up to 50k ₫" */
export function budgetLabel(v: number): string {
  return `Up to ${v >= 1000 ? `${v / 1000}k` : v} ₫`;
}
