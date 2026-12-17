import Link from "next/link";
import type { Food } from "@/lib/queries";

type ThumbFood = Pick<Food, "name" | "imageUrl" | "imageAlt" | "categoryEmoji">;

/**
 * Food photo, or the category emoji when there is no photo yet.
 * `decorative` is for places where the food name is shown right next to the
 * image (cards), so screen readers do not read the name twice.
 */
export function FoodThumb({ food, large = false, decorative = false }: { food: ThumbFood; large?: boolean; decorative?: boolean }) {
  const cls = `food-thumb ${large ? "food-thumb-lg" : ""}`;
  if (food.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={food.imageUrl}
        alt={decorative ? "" : food.imageAlt ?? `Photo of ${food.name}`}
        className={`${cls} food-photo`}
        width={large ? 160 : 56}
        height={large ? 160 : 56}
        loading={large ? "eager" : "lazy"}
        decoding="async"
      />
    );
  }
  return (
    <span className={`${cls} food-thumb-placeholder`} role={decorative ? undefined : "img"} aria-hidden={decorative || undefined} aria-label={decorative ? undefined : `No photo yet for ${food.name}`} title="No photo yet">
      {food.categoryEmoji}
    </span>
  );
}

/** Credit line for a food photo (shown where the license asks for attribution). */
export function PhotoCredit({ food }: { food: Pick<Food, "imageUrl" | "imageAuthor" | "imageLicense" | "imageLicenseUrl" | "imageSourceUrl"> }) {
  if (!food.imageUrl || !food.imageLicense) return null;
  return (
    <p className="photo-credit">
      Photo:{" "}
      {food.imageSourceUrl ? (
        <a href={food.imageSourceUrl} target="_blank" rel="noreferrer">
          {food.imageAuthor || "Unknown author"}
        </a>
      ) : (
        food.imageAuthor || "Unknown author"
      )}
      ,{" "}
      {food.imageLicenseUrl ? (
        <a href={food.imageLicenseUrl} target="_blank" rel="noreferrer license">
          {food.imageLicense}
        </a>
      ) : (
        food.imageLicense
      )}
      , via Wikimedia Commons
    </p>
  );
}

export function FoodCard({ food }: { food: Food }) {
  return (
    <Link href={`/foods/${food.slug}`} className="card food-card">
      <FoodThumb food={food} decorative />
      <span>
        <strong style={{ display: "block" }}>{food.name}</strong>
        <span className="muted small">{food.categoryName}</span>
      </span>
    </Link>
  );
}
