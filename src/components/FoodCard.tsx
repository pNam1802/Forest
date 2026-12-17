import Link from "next/link";
import type { Food, FoodBudget } from "@/lib/queries";

export function FoodThumb({ food, large = false }: { food: Pick<Food, "name" | "imageUrl" | "categoryEmoji">; large?: boolean }) {
  const cls = `food-thumb ${large ? "food-thumb-lg" : ""}`;
  if (food.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={food.imageUrl} alt="" className={cls} style={{ objectFit: "cover" }} />;
  }
  return (
    <span className={cls} aria-hidden>
      {food.categoryEmoji}
    </span>
  );
}

export function FoodCard({ food, price }: { food: Food; price?: FoodBudget }) {
  return (
    <Link href={`/foods/${food.slug}`} className="card food-card">
      <FoodThumb food={food} />
      <span>
        <strong style={{ display: "block" }}>{food.name}</strong>
        <span className="muted small">{food.categoryName}</span>
        {price && (
          <span className="small" style={{ display: "block", marginTop: 2 }}>
            <span className={`badge ${price.reliability === "verified" ? "badge-ok" : "badge-warn"}`}>From {price.label}</span>{" "}
            <span className="muted">
              {price.note} · {price.placeCount} {price.placeCount === 1 ? "place" : "places"}
            </span>
          </span>
        )}
      </span>
    </Link>
  );
}
