import Link from "next/link";
import { listCategories } from "@/lib/queries";
import { coverageLabel } from "@/lib/service-areas";
import { FoodSearchForm } from "@/components/FoodSearchForm";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const categories = listCategories().filter((c) => c.foodCount > 0);
  return (
    <>
      <section className="hero">
        <h1>What should I eat?</h1>
        <p>
          Pick a dish, then find places nearby that serve it. Now covering {coverageLabel()}.
        </p>
        <div style={{ maxWidth: 560 }}>
          <FoodSearchForm />
        </div>
      </section>

      <section className="grid grid-3" style={{ marginBottom: "2rem" }} aria-label="Ways to start">
        <Link href="/random" className="card action-card">
          <span className="action-icon" aria-hidden>🎲</span>
          <h3>Pick for me</h3>
          <span className="muted small">Can&apos;t decide? Get a random dish, then find where to eat it.</span>
        </Link>
        <Link href="/restaurants" className="card action-card">
          <span className="action-icon" aria-hidden>📍</span>
          <h3>Places nearby</h3>
          <span className="muted small">See restaurants and cafés around you on a list and a map.</span>
        </Link>
        <Link href="/foods" className="card action-card">
          <span className="action-icon" aria-hidden>📖</span>
          <h3>Browse foods</h3>
          <span className="muted small">Explore dishes by category: noodles, rice, snacks, drinks and more.</span>
        </Link>
      </section>

      <section aria-labelledby="cats">
        <h2 id="cats">Browse by category</h2>
        {categories.length === 0 ? (
          <div className="card empty">No categories yet.</div>
        ) : (
          <div className="grid grid-cats">
            {categories.map((c) => (
              <Link key={c.id} href={`/foods?category=${c.slug}`} className="card cat-card">
                <span className="cat-emoji" aria-hidden>{c.emoji}</span>
                <strong>{c.name}</strong>
                <span className="muted small">{c.foodCount} {c.foodCount === 1 ? "dish" : "dishes"}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
