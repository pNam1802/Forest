// The areas Food Nearby has restaurant data for (BR-063), shared by the server
// and the browser. Areas are defined in config.areas.

import { config } from "./config";
import { distanceKm, type LatLng } from "./geo";

export type ServiceArea = (typeof config.areas)[number];
export type Bounds = { s: number; w: number; n: number; e: number };
export type AreaLike = {
  center: LatLng;
  coverageRadiusKm: number | null;
  bounds: Bounds | null;
};

export const AREAS: readonly ServiceArea[] = config.areas;
export const DEFAULT_AREA: ServiceArea = AREAS[0];

export function inBounds(p: LatLng, b: Bounds): boolean {
  return p.lat >= b.s && p.lat <= b.n && p.lng >= b.w && p.lng <= b.e;
}

/** Whether a point is inside an area's coverage: its bounds, or its radius. */
export function covers(area: AreaLike, p: LatLng): boolean {
  if (area.bounds) return inBounds(p, area.bounds);
  return area.coverageRadiusKm !== null && distanceKm(p, area.center) <= area.coverageRadiusKm;
}

/** The area that covers a point, or null when the point is outside all of them. */
export function areaAt<T extends AreaLike>(p: LatLng, areas: readonly T[]): T | null {
  return areas.find((a) => covers(a, p)) ?? null;
}

/** "Hoàn Kiếm, Hà Nội and Hồ Chí Minh City" */
export function coverageLabel(areas: readonly { name: string }[] = AREAS): string {
  const names = areas.map((a) => a.name);
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
