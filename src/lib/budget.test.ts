import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { budgetFit, budgetLabel, isBudgetOption, reliability, summarizeBudget, type PriceInput } from "./budget";

const NOW = new Date("2026-12-01T00:00:00Z");
const fresh = "2026-11-20T00:00:00Z";
const old = "2026-01-01T00:00:00Z";
const price = (o: Partial<PriceInput>): PriceInput => ({
  amount: 40_000,
  currency: "VND",
  verification: "verified",
  updatedAt: fresh,
  linkVerified: true,
  ...o,
});

describe("budgetFit (BR-021)", () => {
  it("matches a price at or under the budget", () => {
    assert.equal(budgetFit(price({ amount: 50_000 }), 50_000), "within");
    assert.equal(budgetFit(price({ amount: 50_001 }), 50_000), "over");
  });
  it("never treats an unknown price as affordable", () => {
    assert.equal(budgetFit(price({ amount: null }), 50_000), "unknown");
    assert.equal(budgetFit(price({ amount: 0 }), 50_000), "unknown");
  });
  it("does not mix currencies (BR-019)", () => {
    assert.equal(budgetFit(price({ currency: "USD", amount: 2 }), 50_000), "unknown");
    assert.equal(budgetFit(price({ currency: null }), 50_000), "unknown");
  });
});

describe("reliability (US-010, BR-023)", () => {
  it("is verified only when the price and the link are both verified", () => {
    assert.equal(reliability(price({}), NOW), "verified");
    assert.equal(reliability(price({ linkVerified: false }), NOW), "estimated");
    assert.equal(reliability(price({ verification: null }), NOW), "estimated");
    assert.equal(reliability(price({ verification: "estimated" }), NOW), "estimated");
  });
  it("flags outdated prices", () => {
    assert.equal(reliability(price({ updatedAt: old }), NOW), "verified-stale");
    assert.equal(reliability(price({ verification: "estimated", updatedAt: null }), NOW), "estimated-stale");
  });
});

describe("summarizeBudget (US-010, US-011)", () => {
  it("is unknown when no price is known", () => {
    const s = summarizeBudget([price({ amount: null }), price({ amount: null })], 50_000, NOW);
    assert.equal(s.fit, "unknown");
    assert.equal(s.best, null);
  });
  it("is over when every known price is above the budget", () => {
    assert.equal(summarizeBudget([price({ amount: 80_000 }), price({ amount: null })], 50_000, NOW).fit, "over");
  });
  it("prefers a verified price over a cheaper estimate", () => {
    const s = summarizeBudget(
      [price({ amount: 20_000, verification: "estimated" }), price({ amount: 45_000 })],
      50_000,
      NOW,
    );
    assert.equal(s.fit, "within");
    assert.equal(s.best?.amount, 45_000);
    assert.equal(s.best?.reliability, "verified");
    assert.equal(s.best?.note, "Verified price");
  });
  it("labels an estimate as an estimate", () => {
    const s = summarizeBudget([price({ amount: 20_000, linkVerified: false })], 50_000, NOW);
    assert.equal(s.best?.reliability, "estimated");
    assert.match(s.best!.note, /^Estimated/);
  });
  it("picks the cheapest among equally reliable prices", () => {
    const s = summarizeBudget([price({ amount: 45_000 }), price({ amount: 35_000 })], 50_000, NOW);
    assert.equal(s.best?.amount, 35_000);
  });
});

describe("budget options", () => {
  it("accepts only configured values", () => {
    assert.equal(isBudgetOption(50_000), true);
    assert.equal(isBudgetOption(42_000), false);
  });
  it("labels values in thousands", () => {
    assert.equal(budgetLabel(50_000), "Up to 50k ₫");
  });
});
