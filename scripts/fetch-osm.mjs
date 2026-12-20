// Downloads food places for one area from OpenStreetMap (Overpass API) and
// saves a snapshot to data/<snapshot>. Areas are defined in src/lib/config.ts.
//
// Usage: npm run fetch:osm -- <area id>      e.g. npm run fetch:osm -- hcmc
//        npm run fetch:osm                   lists the areas
//
// The public Overpass servers are often busy, so the area is split into tiles
// and each tile is retried with exponential backoff. When an area has an OSM
// relation id, only places inside that administrative boundary are kept.
// The app reads only the saved snapshots; it never calls Overpass at runtime.
//
// Data © OpenStreetMap contributors, available under the ODbL.

import { writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "../src/lib/config.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const areaId = process.argv[2];
const area = config.areas.find((a) => a.id === areaId);
if (!area) {
  console.log("Usage: npm run fetch:osm -- <area id>");
  console.log(`Areas: ${config.areas.map((a) => `${a.id} (${a.name})`).join(", ")}`);
  process.exit(areaId ? 1 : 0);
}

const OUT = join(ROOT, "data", area.osm.snapshot);
const { bbox: BBOX, tiles: TILES, relationId } = area.osm;
const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];
const USER_AGENT = "FoodNearby-MVP/0.1 (OSM snapshot import)";
const AMENITIES = "^(restaurant|fast_food|cafe|food_court|ice_cream|bar|pub)$";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function tileQuery(s, w, n, e) {
  const box = `(${s},${w},${n},${e})`;
  if (relationId) {
    // Overpass area ids are relation ids plus 3600000000.
    return `[out:json][timeout:600];area(id:${3600000000 + relationId})->.a;nwr["amenity"~"${AMENITIES}"](area.a)${box};out center tags;`;
  }
  return `[out:json][timeout:60];nwr["amenity"~"${AMENITIES}"]${box};out center tags;`;
}

async function fetchTile(s, w, n, e) {
  const query = tileQuery(s, w, n, e);
  let wait = 4000;
  for (let attempt = 0; attempt < 8; attempt++) {
    const url = ENDPOINTS[attempt % ENDPOINTS.length];
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": USER_AGENT },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(relationId ? 660_000 : 90_000),
      });
      const text = await res.text();
      if (!res.ok || !text.trimStart().startsWith("{")) throw new Error(`HTTP ${res.status}`);
      const json = JSON.parse(text);
      if (json.remark && /error|timed out/i.test(json.remark)) throw new Error(json.remark);
      return json.elements ?? [];
    } catch (err) {
      console.warn(`  tile failed (${url.split("/")[2]}, attempt ${attempt + 1}): ${err.message}; retrying in ${wait / 1000}s`);
      await sleep(wait);
      wait = Math.min(wait * 2, 60_000);
    }
  }
  throw new Error("Tile failed after all retries");
}

console.log(`Fetching ${area.name}${relationId ? ` (inside OSM relation ${relationId})` : ""}`);
const byKey = new Map();
const dLat = (BBOX.n - BBOX.s) / TILES;
const dLng = (BBOX.e - BBOX.w) / TILES;
for (let i = 0; i < TILES; i++) {
  for (let j = 0; j < TILES; j++) {
    const s = +(BBOX.s + i * dLat).toFixed(5);
    const w = +(BBOX.w + j * dLng).toFixed(5);
    const n = +(s + dLat).toFixed(5);
    const e = +(w + dLng).toFixed(5);
    console.log(`Tile ${i * TILES + j + 1}/${TILES * TILES}: ${s},${w},${n},${e}`);
    const elements = await fetchTile(s, w, n, e);
    for (const el of elements) byKey.set(`${el.type}/${el.id}`, el);
    console.log(`  ${elements.length} elements (total unique ${byKey.size})`);
    await sleep(1500); // be polite to the public server
  }
}

await mkdir(dirname(OUT), { recursive: true });
await writeFile(
  OUT,
  JSON.stringify(
    {
      source: "OpenStreetMap via Overpass API",
      attribution: "© OpenStreetMap contributors (ODbL)",
      area: area.id,
      fetched_at: new Date().toISOString(),
      bbox: BBOX,
      relation: relationId,
      elements: [...byKey.values()],
    },
    null,
    0,
  ),
);
console.log(`Saved ${byKey.size} places to ${OUT}`);
