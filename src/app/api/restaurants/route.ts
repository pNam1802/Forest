import { NextResponse, type NextRequest } from "next/server";
import { findRestaurants } from "@/lib/queries";
import { config } from "@/lib/config";
import { isValidLatLng } from "@/lib/geo";
import { isBudgetOption } from "@/lib/budget";

export const dynamic = "force-dynamic";

const SLUG = /^[a-z0-9-]{1,80}$/;

export function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const center = { lat: Number(sp.get("lat")), lng: Number(sp.get("lng")) };
  if (!isValidLatLng(center)) {
    return NextResponse.json({ error: "A valid location is required." }, { status: 400 });
  }
  const radius = Number(sp.get("radius") ?? config.search.defaultRadiusKm);
  if (!Number.isFinite(radius) || radius <= 0 || radius > config.search.maxRadiusKm) {
    return NextResponse.json({ error: `Distance must be between 0 and ${config.search.maxRadiusKm} km.` }, { status: 400 });
  }
  const food = sp.get("food") ?? undefined;
  const category = sp.get("category") ?? undefined;
  if ((food && !SLUG.test(food)) || (category && !SLUG.test(category))) {
    return NextResponse.json({ error: "Invalid filter." }, { status: 400 });
  }
  const budgetParam = sp.get("budget");
  const budget = budgetParam ? Number(budgetParam) : undefined;
  if (budget !== undefined && !isBudgetOption(budget)) {
    return NextResponse.json({ error: "Invalid budget." }, { status: 400 });
  }
  const sort = sp.get("sort") === "distance" ? "distance" : "relevance";
  const type = sp.get("type") ?? undefined;

  try {
    const data = findRestaurants({ center, radiusKm: radius, foodSlug: food, categorySlug: category, type, sort, budget });
    return NextResponse.json(data);
  } catch (err) {
    console.error("[api/restaurants]", err);
    return NextResponse.json({ error: "Could not load places. Please try again." }, { status: 500 });
  }
}
