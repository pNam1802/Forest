import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getFoodBySlug, listCategories } from "@/lib/queries";
import { FoodThumb } from "@/components/FoodCard";
import { RestaurantFinder } from "@/components/RestaurantFinder";
import { SaveButton } from "@/components/account/SaveButton";
import { getCurrentUser } from "@/lib/user-session";
import { isFavorite } from "@/lib/favorites";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const food = getFoodBySlug((await params).slug);
  return { title: food?.name ?? "Food not found" };
}

export default async function FoodDetailPage({ params }: Props) {
  const food = getFoodBySlug((await params).slug);
  if (!food) notFound();
  const user = await getCurrentUser();

  return (
    <div className="stack">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/foods">Foods</Link> › <Link href={`/foods?category=${food.categorySlug}`}>{food.categoryName}</Link> ›{" "}
        {food.name}
      </nav>

      <section className="detail-head">
        <FoodThumb food={food} large />
        <div style={{ flex: 1, minWidth: 240 }}>
          <div className="spread" style={{ alignItems: "flex-start" }}>
            <h1>{food.name}</h1>
            <SaveButton
              type="food"
              itemId={food.id}
              name={food.name}
              signedIn={!!user}
              initialSaved={!!user && isFavorite(user.id, "food", food.id)}
            />
          </div>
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
