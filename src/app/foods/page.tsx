import Link from "next/link";
import type { Metadata } from "next";
import { foodBudgetsInArea, getCategory, listCategories, searchFoods } from "@/lib/queries";
import { budgetLabel, isBudgetOption } from "@/lib/budget";
import { config } from "@/lib/config";
import { FoodSearchForm } from "@/components/FoodSearchForm";
import { FoodCard } from "@/components/FoodCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Foods" };

type Props = { searchParams: Promise<{ q?: string; category?: string; budget?: string }> };

export default async function FoodsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80);
  const categories = listCategories();
  const category = sp.category ? getCategory(sp.category) : null;
  const budget = sp.budget && isBudgetOption(Number(sp.budget)) ? Number(sp.budget) : null;
  const allFoods = searchFoods({ q, categorySlug: category?.slug });

  // US-010: a food matches a budget when an eligible place in the area sells it
  // within the budget. The foods page has no user location, so the area is the
  // launch coverage area.
  const area = config.launchArea;
  const prices = budget ? foodBudgetsInArea(budget, area.center, area.coverageRadiusKm) : null;
  const foods = prices ? allFoods.filter((f) => prices.within.has(f.id)) : allFoods;
  const overBudget = prices ? allFoods.filter((f) => prices.overBudget.has(f.id)).length : 0;
  const noPrice = prices ? allFoods.length - foods.length - overBudget : 0;

  const hrefFor = (slug?: string | null, b: number | null = budget) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (slug) p.set("category", slug);
    if (b) p.set("budget", String(b));
    const s = p.toString();
    return s ? `/foods?${s}` : "/foods";
  };

  return (
    <div className="stack">
      <div>
        <h1>{category ? `${category.emoji} ${category.name}` : "Foods"}</h1>
        <p className="muted">Search by name with or without Vietnamese accents.</p>
      </div>
      <FoodSearchForm defaultValue={q} category={category?.slug} budget={budget ?? undefined} />

      <nav className="chips" aria-label="Filter by category">
        <Link href={hrefFor()} className={`chip ${!category ? "active" : ""}`} aria-current={!category ? "page" : undefined}>
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={hrefFor(c.slug)}
            className={`chip ${category?.id === c.id ? "active" : ""}`}
            aria-current={category?.id === c.id ? "page" : undefined}
          >
            <span aria-hidden>{c.emoji}</span> {c.name}
          </Link>
        ))}
      </nav>

      <nav className="chips" aria-label="Dish budget">
        <span className="small muted" style={{ alignSelf: "center" }}>
          Budget:
        </span>
        <Link href={hrefFor(category?.slug, null)} className={`chip ${!budget ? "active" : ""}`} aria-current={!budget ? "page" : undefined}>
          Any
        </Link>
        {config.budget.optionsVnd.map((v) => (
          <Link
            key={v}
            href={hrefFor(category?.slug, v)}
            className={`chip ${budget === v ? "active" : ""}`}
            aria-current={budget === v ? "page" : undefined}
          >
            {budgetLabel(v)}
          </Link>
        ))}
      </nav>

      {budget && (
        <div className="notice notice-info small" role="status">
          Showing dishes sold for {budgetLabel(budget).replace("Up to ", "")} or less at a place in {area.name}.{" "}
          {noPrice + overBudget > 0 && (
            <>
              Not shown: {[noPrice && `${noPrice} with no known price`, overBudget && `${overBudget} above this budget`]
                .filter(Boolean)
                .join(" and ")}
              .{" "}
            </>
          )}
          Estimated prices are marked; check with the restaurant before you go.{" "}
          <Link href={hrefFor(category?.slug, null)}>Clear budget</Link>
        </div>
      )}

      {(q || category || budget) && (
        <div className="row small muted" aria-live="polite">
          {foods.length} {foods.length === 1 ? "result" : "results"}
          {q && <> for “{q}”</>}
          {category && <> in {category.name}</>}
          {budget && <> · {budgetLabel(budget)}</>}
          <Link href="/foods" className="chip">
            Clear all <span className="chip-x" aria-hidden>×</span>
          </Link>
        </div>
      )}

      {foods.length === 0 ? (
        <div className="card empty">
          <div className="empty-icon" aria-hidden>🔍</div>
          <p>
            <strong>No dishes found{q ? ` for “${q}”` : ""}.</strong>
          </p>
          <p>Check the spelling, try a shorter word, or browse another category.</p>
          <div className="row" style={{ justifyContent: "center" }}>
            {budget && (
              <Link href={hrefFor(category?.slug, null)} className="btn">
                Clear budget
              </Link>
            )}
            {(q || category) && <Link href="/foods" className="btn">Show all foods</Link>}
            <Link href="/random" className="btn">Pick a random dish</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-foods">
          {foods.map((f) => (
            <FoodCard key={f.id} food={f} price={prices?.within.get(f.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
