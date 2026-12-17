"use client";

// Location state (BR-001, BR-002, BR-005, US-013).
// - Never requests GPS automatically; only when the user presses the button.
// - Falls back to a manually chosen place, a point or area picked on the map,
//   or the launch-area default.
// - The last GPS fix is remembered so the user can return to it (US-013).
// - Both are kept in sessionStorage only (this tab), never sent to the server
//   except as a search parameter.

import { useCallback, useEffect, useState } from "react";
import { config } from "@/lib/config";
import { describeArea } from "@/lib/area";

export type LocationSource = "gps" | "manual" | "map" | "default";
export type GeoStatus = "idle" | "requesting" | "denied" | "unavailable" | "timeout" | "unsupported";
export type UserLocation = { lat: number; lng: number; label: string; source: LocationSource };

export const PRESET_PLACES: UserLocation[] = config.landmarks.map((l) => ({ ...l, source: "manual" as const }));

const DEFAULT_LOCATION: UserLocation = {
  ...config.launchArea.center,
  label: "Hoàn Kiếm Lake (default)",
  source: "default",
};

const KEY = "fn:location";
const GPS_KEY = "fn:last-gps";

function readSaved(key: string): UserLocation | null {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(key) ?? "null") as UserLocation | null;
    return parsed && typeof parsed.lat === "number" && typeof parsed.lng === "number" ? parsed : null;
  } catch {
    return null;
  }
}

function save(key: string, loc: UserLocation) {
  try {
    sessionStorage.setItem(key, JSON.stringify(loc));
  } catch {
    /* ignore */
  }
}

/** A location for a point chosen on the map, labelled by the nearest landmark. */
export function mapLocation(p: { lat: number; lng: number }): UserLocation {
  const lat = Number(p.lat.toFixed(5));
  const lng = Number(p.lng.toFixed(5));
  return { lat, lng, label: describeArea({ lat, lng }), source: "map" };
}

export function useLocation() {
  const [location, setLocationState] = useState<UserLocation>(DEFAULT_LOCATION);
  const [lastGps, setLastGps] = useState<UserLocation | null>(null);
  const [status, setStatus] = useState<GeoStatus>("idle");

  useEffect(() => {
    const saved = readSaved(KEY);
    if (saved) setLocationState(saved);
    setLastGps(readSaved(GPS_KEY));
  }, []);

  const setLocation = useCallback((loc: UserLocation) => {
    setLocationState(loc);
    // A new place was chosen, so an earlier location warning no longer applies.
    if (loc.source !== "gps") setStatus("idle");
    save(KEY, loc);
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
        const loc: UserLocation = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          label: "Your current location",
          source: "gps",
        };
        setLastGps(loc);
        save(GPS_KEY, loc);
        setLocation(loc);
      },
      (err) => {
        setStatus(err.code === err.PERMISSION_DENIED ? "denied" : err.code === err.TIMEOUT ? "timeout" : "unavailable");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }, [setLocation]);

  /** Go back to the user's own position: the last GPS fix, or ask for one. */
  const returnToMyLocation = useCallback(() => {
    if (lastGps) setLocation(lastGps);
    else requestGps();
  }, [lastGps, setLocation, requestGps]);

  const reset = useCallback(() => setLocation(DEFAULT_LOCATION), [setLocation]);

  return { location, lastGps, status, setLocation, requestGps, returnToMyLocation, reset };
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
