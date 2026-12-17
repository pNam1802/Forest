"use client";

// Location state (BR-001, BR-002, BR-005).
// - Never requests GPS automatically; only when the user presses the button.
// - Falls back to a manually chosen place, or the launch-area default.
// - The chosen point is kept in sessionStorage only (this tab), never sent to
//   the server except as a search parameter.

import { useCallback, useEffect, useState } from "react";
import { config } from "@/lib/config";

export type LocationSource = "gps" | "manual" | "default";
export type GeoStatus = "idle" | "requesting" | "denied" | "unavailable" | "timeout" | "unsupported";
export type UserLocation = { lat: number; lng: number; label: string; source: LocationSource };

export const PRESET_PLACES: UserLocation[] = [
  { lat: 21.0287, lng: 105.8524, label: "Hoàn Kiếm Lake", source: "manual" },
  { lat: 21.0352, lng: 105.8521, label: "Old Quarter (Tạ Hiện)", source: "manual" },
  { lat: 21.0385, lng: 105.8495, label: "Đồng Xuân Market", source: "manual" },
  { lat: 21.0287, lng: 105.8489, label: "St. Joseph's Cathedral", source: "manual" },
  { lat: 21.0242, lng: 105.8577, label: "Hà Nội Opera House", source: "manual" },
];

const DEFAULT_LOCATION: UserLocation = {
  ...config.launchArea.center,
  label: "Hoàn Kiếm Lake (default)",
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
    // A new place was chosen, so an earlier location warning no longer applies.
    if (loc.source !== "gps") setStatus("idle");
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
