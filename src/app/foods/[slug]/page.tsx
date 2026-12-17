import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getFoodBySlug, listCategories } from "@/lib/queries";
import { FoodThumb, PhotoCredit } from "@/components/FoodCard";
import { RestaurantFinder } from "@/components/RestaurantFinder";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const food = getFoodBySlug((await params).slug);
  return { title: food?.name ?? "Food not found" };
}

export default async function FoodDetailPage({ params }: Props) {
  const food = getFoodBySlug((await params).slug);
  if (!food) notFound();

  return (
    <div className="stack">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/foods">Foods</Link> › <Link href={`/foods?category=${food.categorySlug}`}>{food.categoryName}</Link> ›{" "}
        {food.name}
      </nav>

      <section className="detail-head">
        <figure className="food-figure">
          <FoodThumb food={food} large />
          <figcaption>
            <PhotoCredit food={food} />
          </figcaption>
        </figure>
        <div style={{ flex: 1, minWidth: 240 }}>
          <h1>{food.name}</h1>
          <p className="muted" style={{ marginBottom: "0.5rem" }}>
            <Link href={`/foods?category=${food.categorySlug}`}>
              {food.categoryEmoji} {food.categoryName}
            </Link>
          </p>
          {food.description ? <p>{food.description}</p> : <p className="muted">No description yet.</p>}
        </div>
      </section>

      <section aria-labelledby="where">
        <h2 id="where">Where to eat {food.name} nearby</h2>
        <p className="muted small">
          Places marked <strong>Verified</strong> have been confirmed by our team. Others may serve this dish, but it
          has not been confirmed.
        </p>
        <RestaurantFinder foodSlug={food.slug} foodName={food.name} categories={listCategories()} />
      </section>
    </div>
  );
}
