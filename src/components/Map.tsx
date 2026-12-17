"use client";

import dynamic from "next/dynamic";

// Leaflet needs `window`, so load the map only in the browser.
export const Map = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <div className="map-box skeleton" role="status" aria-label="Loading map" />,
});
