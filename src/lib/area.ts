// Describing a searched area in words (US-013: "the selected area is clearly indicated").

import { config } from "./config";
import { distanceKm, formatDistance, type LatLng } from "./geo";

/** Landmarks closer than this are used to name a point on the map. */
const NEAR_KM = 1.5;

export function nearestLandmark(p: LatLng): { label: string; distanceKm: number } | null {
  let best: { label: string; distanceKm: number } | null = null;
  for (const l of config.landmarks) {
    const d = distanceKm(p, l);
    if (!best || d < best.distanceKm) best = { label: l.label, distanceKm: d };
  }
  return best;
}

/** "Map area near Đồng Xuân Market (300 m away)", or coordinates when nothing is near. */
export function describeArea(p: LatLng): string {
  const near = nearestLandmark(p);
  if (near && near.distanceKm <= NEAR_KM) {
    return near.distanceKm < 0.1
      ? `Map area at ${near.label}`
      : `Map area near ${near.label} (${formatDistance(near.distanceKm)} away)`;
  }
  return `Map area at ${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`;
}

/**
 * True when the map has been moved far enough from the searched point that
 * offering "Search this area" makes sense: a fifth of the radius, at least 150 m.
 */
export function movedEnough(searchCenter: LatLng, mapCenter: LatLng, radiusKm: number): boolean {
  return distanceKm(searchCenter, mapCenter) > Math.max(0.15, radiusKm * 0.2);
}
