// Configurable product defaults (BUSINESS_RULES.md section 17).
// Keep these values out of UI components (BR rule 19.5).

// This file has no imports so scripts/fetch-osm.mjs can load it directly.

export const config = {
  // The default area: used when the user does not share a location.
  launchArea: {
    name: "Hoàn Kiếm, Hà Nội",
    // Hoàn Kiếm Lake, used as the default location when the user does not share theirs.
    center: { lat: 21.0287, lng: 105.8524 },
    // Users farther than this from the center are told that coverage is limited (BR-063).
    coverageRadiusKm: 2.5,
  },
  // Every area with restaurant data (BR-063). The first one is the default.
  // A point is covered when it is within coverageRadiusKm of the center, or
  // inside bounds when an area has them. Landmarks are the places users can
  // pick instead of sharing their location (BR-002). Coordinates come from
  // OpenStreetMap.
  areas: [
    {
      id: "hoan-kiem",
      name: "Hoàn Kiếm, Hà Nội",
      city: "Hà Nội",
      center: { lat: 21.0287, lng: 105.8524 },
      coverageRadiusKm: 2.5,
      bounds: null,
      landmarks: [
        { lat: 21.0287, lng: 105.8524, label: "Hoàn Kiếm Lake" },
        { lat: 21.0352, lng: 105.8521, label: "Old Quarter (Tạ Hiện)" },
        { lat: 21.0385, lng: 105.8495, label: "Đồng Xuân Market" },
        { lat: 21.0287, lng: 105.8489, label: "St. Joseph's Cathedral" },
        { lat: 21.0242, lng: 105.8577, label: "Hà Nội Opera House" },
      ],
      osm: {
        snapshot: "osm-hoan-kiem.json",
        bbox: { s: 21.012, w: 105.838, n: 21.04, e: 105.866 },
        relationId: null,
        tiles: 3,
      },
    },
    {
      id: "hcmc",
      name: "Hồ Chí Minh City",
      city: "TP. Hồ Chí Minh",
      center: { lat: 10.77257, lng: 106.69802 },
      coverageRadiusKm: null,
      // The bounding box of the city's administrative boundary (OSM relation
      // 1973756, after the July 2025 merger with Bình Dương and Bà Rịa–Vũng Tàu).
      bounds: { s: 8.3457, w: 105.9769, n: 11.5016, e: 108.4311 },
      landmarks: [
        { lat: 10.77257, lng: 106.69802, label: "Bến Thành Market" },
        { lat: 10.77974, lng: 106.69905, label: "Notre-Dame Cathedral Saigon" },
        { lat: 10.77671, lng: 106.70322, label: "Saigon Opera House" },
        { lat: 10.77541, lng: 106.70014, label: "Nguyễn Huệ Walking Street" },
        { lat: 10.76759, lng: 106.69436, label: "Bùi Viện Street" },
        { lat: 10.74933, lng: 106.65107, label: "Bình Tây Market (Chợ Lớn)" },
      ],
      osm: {
        snapshot: "osm-hcmc.json",
        bbox: { s: 8.3457, w: 105.9769, n: 11.5016, e: 108.4311 },
        // Only places inside the administrative boundary are kept. One query for
        // the whole boundary: tiling makes Overpass load the large boundary again
        // for every tile, which is much slower.
        relationId: 1973756,
        tiles: 1,
      },
    },
  ],
  search: {
    defaultRadiusKm: 3, // BR-004
    maxRadiusKm: 10,
    radiusOptionsKm: [0.5, 1, 2, 3, 5, 10],
    resultLimit: 200,
  },
  verification: {
    expiryDays: 90, // BR-017
  },
  prices: {
    freshnessDays: 90, // BR-023
    currency: "VND", // BR-019
  },
  random: {
    recentHistorySize: 8, // BR-033
  },
  // BR-025 initial recommendation weights (must total 100).
  recommendationWeights: {
    distance: 35,
    rating: 25,
    budget: 20,
    preference: 10,
    searchContext: 10,
  },
  admin: {
    sessionHours: 12,
  },
  // Launch readiness (BR-063): the launch area is ready when every launch food
  // has at least this many verified restaurants.
  coverage: {
    minVerifiedRestaurants: 3,
    // The most common foods in the catalog. Names must match the foods table.
    launchFoods: [
      "Phở bò",
      "Phở gà",
      "Bún chả",
      "Bún riêu",
      "Bún đậu mắm tôm",
      "Bún thang",
      "Bánh mì",
      "Bánh cuốn",
      "Nem rán",
      "Phở cuốn",
      "Gỏi cuốn",
      "Bánh tôm",
      "Chả cá",
      "Xôi",
      "Cà phê trứng",
    ],
  },
  // Areas a local specialty can be associated with (BR-047).
  specialties: {
    areas: ["Hà Nội", "Hoàn Kiếm", "TP. Hồ Chí Minh"],
  },
} as const;

export type RecommendationFactor = keyof typeof config.recommendationWeights;
