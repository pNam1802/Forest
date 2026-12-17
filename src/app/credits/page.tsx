import Link from "next/link";
import type { Metadata } from "next";
import { searchFoods } from "@/lib/queries";
import { FoodThumb, PhotoCredit } from "@/components/FoodCard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Photo credits" };

export default function CreditsPage() {
  const foods = searchFoods();
  const withPhoto = foods.filter((f) => f.imageUrl);
  const without = foods.filter((f) => !f.imageUrl);
  return (
    <div className="stack">
      <div>
        <h1>Photo credits</h1>
        <p className="muted">
          Food photos come from Wikimedia Commons under free licenses. Each photo was resized and cropped to a square.
          Place data © OpenStreetMap contributors (ODbL).
        </p>
      </div>
      <ul className="credits-list">
        {withPhoto.map((f) => (
          <li key={f.id} className="card credits-item">
            <FoodThumb food={f} decorative />
            <div>
              <Link href={`/foods/${f.slug}`}>
                <strong>{f.name}</strong>
              </Link>
              <PhotoCredit food={f} />
            </div>
          </li>
        ))}
      </ul>
      {without.length > 0 && (
        <p className="muted small">
          No photo yet: {without.map((f) => f.name).join(", ")}. These show the category icon instead.
        </p>
      )}
    </div>
  );
}
