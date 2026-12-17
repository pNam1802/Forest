"use client";

// Leaflet map with OpenStreetMap tiles. Loaded only in the browser.
// Uses circle markers so no marker image assets are needed.

import { useEffect, useRef } from "react";
import L from "leaflet";

export type MapMarker = {
  id: number;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  tone?: "verified" | "maybe" | "plain";
  href?: string;
};

type Props = {
  center: { lat: number; lng: number };
  userPoint?: { lat: number; lng: number; label: string } | null;
  markers: MapMarker[];
  selectedId?: number | null;
  onSelect?: (id: number) => void;
  onMapClick?: (p: { lat: number; lng: number }) => void;
  /** Called when the user moves the map (drag, zoom, keyboard), not when the app does. */
  onUserMove?: (center: { lat: number; lng: number }) => void;
  /** Extra controls drawn over the map, e.g. a "Search this area" button. */
  children?: React.ReactNode;
  radiusKm?: number;
  zoom?: number;
  className?: string;
  ariaLabel?: string;
};

const TONE: Record<NonNullable<MapMarker["tone"]>, string> = {
  verified: "#15803d",
  maybe: "#d97706",
  plain: "#2563eb",
};

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export default function MapView({
  center,
  userPoint,
  markers,
  selectedId,
  onSelect,
  onMapClick,
  onUserMove,
  children,
  radiusKm,
  zoom = 15,
  className = "map-box",
  ariaLabel = "Map",
}: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const markerRefs = useRef(new Map<number, L.CircleMarker>());
  const pendingCenter = useRef<L.LatLngExpression | null>(null);
  const clickRef = useRef(onMapClick);
  const moveRef = useRef(onUserMove);
  moveRef.current = onUserMove;
  // Set while the app itself moves the map, so that move is not reported as the user's.
  const programmatic = useRef(false);
  const appMove = (fn: () => void) => {
    programmatic.current = true;
    fn();
    // setView to the same spot may not fire moveend; never swallow the next user move.
    window.setTimeout(() => (programmatic.current = false), 700);
  };
  const selectRef = useRef(onSelect);
  clickRef.current = onMapClick;
  selectRef.current = onSelect;

  // Create map once.
  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: true, scrollWheelZoom: true }).setView([center.lat, center.lng], zoom);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    m.on("click", (e: L.LeafletMouseEvent) => clickRef.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }));
    m.on("moveend", () => {
      if (programmatic.current) {
        programmatic.current = false;
        return;
      }
      const c = m.getCenter();
      moveRef.current?.({ lat: c.lat, lng: c.lng });
    });
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    // The map can be created while hidden (mobile "List" view) or resized later.
    // Leaflet must be told its real size, or it draws no tiles.
    const ro = new ResizeObserver(() => {
      if (!el.current || el.current.offsetWidth === 0) return;
      appMove(() => m.invalidateSize());
      // Keep the search centre in view after the map first becomes visible.
      if (pendingCenter.current) {
        const c = pendingCenter.current;
        appMove(() => m.setView(c, m.getZoom()));
        pendingCenter.current = null;
      }
    });
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recenter when the search center changes.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (el.current && el.current.offsetWidth === 0) {
      pendingCenter.current = [center.lat, center.lng];
      return;
    }
    appMove(() => m.setView([center.lat, center.lng], m.getZoom()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center.lat, center.lng]);

  // Draw markers.
  useEffect(() => {
    const g = layer.current;
    if (!g) return;
    g.clearLayers();
    markerRefs.current.clear();
    if (radiusKm) {
      L.circle([center.lat, center.lng], {
        radius: radiusKm * 1000,
        color: "#c2410c",
        weight: 1,
        fillOpacity: 0.04,
        interactive: false,
      }).addTo(g);
    }
    if (userPoint) {
      L.circleMarker([userPoint.lat, userPoint.lng], {
        radius: 8,
        color: "#fff",
        weight: 3,
        fillColor: "#c2410c",
        fillOpacity: 1,
      })
        .bindTooltip(escapeHtml(userPoint.label))
        .addTo(g);
    }
    for (const mk of markers) {
      const color = TONE[mk.tone ?? "plain"];
      const cm = L.circleMarker([mk.lat, mk.lng], {
        radius: 7,
        color: "#fff",
        weight: 2,
        fillColor: color,
        fillOpacity: 0.95,
      });
      const link = mk.href ? `<br/><a href="${escapeHtml(mk.href)}">View details</a>` : "";
      cm.bindPopup(
        `<div class="map-popup"><strong>${escapeHtml(mk.title)}</strong>${mk.subtitle ? `<span>${escapeHtml(mk.subtitle)}</span>` : ""}${link}</div>`,
      );
      cm.on("click", () => selectRef.current?.(mk.id));
      cm.addTo(g);
      markerRefs.current.set(mk.id, cm);
    }
  }, [markers, userPoint, radiusKm, center.lat, center.lng]);

  // Highlight the selected marker.
  useEffect(() => {
    for (const [id, cm] of markerRefs.current) {
      const sel = id === selectedId;
      const hidden = !el.current || el.current.offsetWidth === 0;
      cm.setStyle({ radius: sel ? 11 : 7, weight: sel ? 3 : 2 } as L.CircleMarkerOptions);
      if (sel) {
        cm.bringToFront();
        if (hidden) {
          pendingCenter.current = cm.getLatLng();
        } else {
          cm.openPopup();
          appMove(() => map.current?.panTo(cm.getLatLng()));
        }
      }
    }
  }, [selectedId, markers]);

  return (
    <div className="map-wrap">
      <div ref={el} className={className} role="region" aria-label={ariaLabel} />
      {children}
    </div>
  );
}
