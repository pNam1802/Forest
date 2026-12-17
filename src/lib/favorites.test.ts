// Favorites rules (US-017, BR-041, BR-058), run against a temporary database.
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "fn-fav-"));
process.env.DATABASE_PATH = join(dir, "test.db");
let fav: typeof import("./favorites");
let a: number;
let b: number;
let food: number;
let place: number;

before(async () => {
  const users = await import("./users");
  fav = await import("./favorites");
  const { getDb } = await import("./db");
  a = (await users.registerUser("a@example.com", "password a1")).id;
  b = (await users.registerUser("b@example.com", "password b1")).id;
  food = (getDb().prepare("SELECT id FROM foods WHERE slug = 'pho-bo'").get() as { id: number }).id;
  place = (getDb().prepare("SELECT id FROM restaurants WHERE status = 'active' LIMIT 1").get() as { id: number }).id;
});
after(() => {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    /* Windows may still hold the file */
  }
});

describe("favorites", () => {
  it("saves foods and places and lists them", () => {
    fav.addFavorite(a, "food", food);
    fav.addFavorite(a, "restaurant", place);
    const list = fav.listFavorites(a);
    assert.deepEqual(list.foods.map((f) => f.id), [food]);
    assert.deepEqual(list.restaurants.map((r) => r.id), [place]);
    assert.equal(fav.isFavorite(a, "food", food), true);
  });
  it("does not create duplicates", () => {
    fav.addFavorite(a, "food", food);
    fav.addFavorite(a, "food", food);
    assert.equal(fav.listFavorites(a).foods.length, 1);
  });
  it("keeps each user's list private", () => {
    assert.deepEqual(fav.listFavorites(b), { foods: [], restaurants: [] });
    assert.equal(fav.isFavorite(b, "food", food), false);
    // B removing the same item must not touch A's favorite.
    fav.removeFavorite(b, "food", food);
    assert.equal(fav.isFavorite(a, "food", food), true);
  });
  it("removes a favorite", () => {
    fav.removeFavorite(a, "food", food);
    assert.equal(fav.isFavorite(a, "food", food), false);
    assert.equal(fav.listFavorites(a).restaurants.length, 1);
  });
  it("refuses items that do not exist", () => {
    assert.throws(() => fav.addFavorite(a, "food", 999_999), fav.FavoriteError);
    assert.throws(() => fav.addFavorite(a, "restaurant", -1), fav.FavoriteError);
  });
  it("checks the type", () => {
    assert.equal(fav.isFavoriteType("food"), true);
    assert.equal(fav.isFavoriteType("user"), false);
  });
});
