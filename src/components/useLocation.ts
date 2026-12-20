"use client";

// Location state (BR-001, BR-002, BR-005).
// - Never requests GPS automatically; only when the user presses the button.
// - Falls back to a manually chosen place, or the launch-area default.
// - The chosen point is kept in sessionStorage only (this tab), never sent to
//   the server except as a search parameter.

import { useCallback, useEffect, useState } from "react";
import { AREAS, DEFAULT_AREA } from "@/lib/service-areas";

export type LocationSource = "gps" | "manual" | "default";
export type GeoStatus = "idle" | "requesting" | "denied" | "unavailable" | "timeout" | "unsupported";
export type UserLocation = { lat: number; lng: number; label: string; source: LocationSource };

/** Landmarks users can pick, grouped by area (config.areas). */
export const PRESET_GROUPS: { area: string; places: UserLocation[] }[] = AREAS.map((a) => ({
  area: a.city,
  places: a.landmarks.map((l) => ({ lat: l.lat, lng: l.lng, label: `${l.label}, ${a.city}`, source: "manual" as const })),
}));

export const PRESET_PLACES: UserLocation[] = PRESET_GROUPS.flatMap((g) => g.places);

/** The center of an area, as a location to search from. */
export function areaLocation(area: (typeof AREAS)[number]): UserLocation {
  const first = area.landmarks[0];
  return { ...area.center, label: first ? `${first.label}, ${area.city}` : area.name, source: "manual" };
}

const DEFAULT_LOCATION: UserLocation = {
  ...DEFAULT_AREA.center,
  label: `${DEFAULT_AREA.landmarks[0]?.label ?? DEFAULT_AREA.name} (default)`,
  source: "default",
};

const KEY = "fn:location";

export function useLocation() {
  const [location, setLocationState] = useState<UserLocation>(DEFAULT_LOCATION);
  const [status, setStatus] = useState<GeoStatus>("idle");

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as UserLocation;
        if (typeof parsed.lat === "number" && typeof parsed.lng === "number") setLocationState(parsed);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const setLocation = useCallback((loc: UserLocation) => {
    setLocationState(loc);
    try {
      sessionStorage.setItem(KEY, JSON.stringify(loc));
    } catch {
      /* ignore */
    }
  }, []);

  const requestGps = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("unsupported");
      return;
    }
    setStatus("requesting");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStatus("idle");
        setLocation({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          label: "Your current location",
          source: "gps",
        });
      },
      (err) => {
        setStatus(err.code === err.PERMISSION_DENIED ? "denied" : err.code === err.TIMEOUT ? "timeout" : "unavailable");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }, [setLocation]);

  const reset = useCallback(() => setLocation(DEFAULT_LOCATION), [setLocation]);

  return { location, status, setLocation, requestGps, reset };
}

export function geoStatusMessage(status: GeoStatus): string | null {
  switch (status) {
    case "denied":
      return "Location access was denied. You can still choose a place from the list or click the map.";
    case "timeout":
      return "Finding your location took too long. Try again, or choose a place instead.";
    case "unavailable":
      return "Your location is not available right now. Choose a place instead.";
    case "unsupported":
      return "This browser does not support location. Choose a place instead.";
    default:
      return null;
  }
}
