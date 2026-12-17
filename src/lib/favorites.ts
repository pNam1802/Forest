// Favorites (US-017, BR-041, BR-058).
//
// Every function takes the user id from the caller's server-side session;
// nothing here accepts a user id from the browser. Queries always filter by
// that user id, so one user can never read or change another user's list.

import "server-only";
import { getDb } from "./db";

export type FavoriteType = "food" | "restaurant";

export function isFavoriteType(v: unknown): v is FavoriteType {
  return v === "food" || v === "restaurant";
}

export class FavoriteError extends Error {}

function itemExists(type: FavoriteType, id: number): boolean {
  const sql =
    type === "food"
      ? "SELECT 1 FROM foods WHERE id = ? AND active = 1"
      : "SELECT 1 FROM restaurants WHERE id = ? AND status != 'inactive'";
  return !!getDb().prepare(sql).get(id);
}

/** Saves an item. Saving it again changes nothing (no duplicates). */
export function addFavorite(userId: number, type: FavoriteType, itemId: number): void {
  if (!Number.isInteger(itemId) || itemId <= 0 || !itemExists(type, itemId)) {
    throw new FavoriteError("This item cannot be saved.");
  }
  getDb()
    .prepare("INSERT OR IGNORE INTO favorites (user_id, item_type, item_id) VALUES (?, ?, ?)")
    .run(userId, type, itemId);
}

export function removeFavorite(userId: number, type: FavoriteType, itemId: number): void {
  getDb()
    .prepare("DELETE FROM favorites WHERE user_id = ? AND item_type = ? AND item_id = ?")
    .run(userId, type, itemId);
}

export function isFavorite(userId: number, type: FavoriteType, itemId: number): boolean {
  return !!getDb()
    .prepare("SELECT 1 FROM favorites WHERE user_id = ? AND item_type = ? AND item_id = ?")
    .get(userId, type, itemId);
}

export type SavedFood = { id: number; slug: string; name: string; categoryName: string; categoryEmoji: string; imageUrl: string | null };
export type SavedRestaurant = { id: number; name: string; address: string | null; amenity: string | null; status: string };

export function listFavorites(userId: number): { foods: SavedFood[]; restaurants: SavedRestaurant[] } {
  const db = getDb();
  const foods = db
    .prepare(
      `SELECT f.id, f.slug, f.name, c.name AS categoryName, c.emoji AS categoryEmoji, f.image_url AS imageUrl
       FROM favorites fav
       JOIN foods f ON f.id = fav.item_id AND f.active = 1
       JOIN categories c ON c.id = f.category_id
       WHERE fav.user_id = ? AND fav.item_type = 'food'
       ORDER BY fav.created_at DESC, fav.id DESC`,
    )
    .all(userId) as SavedFood[];
  const restaurants = db
    .prepare(
      `SELECT r.id, r.name, r.address, r.amenity, r.status
       FROM favorites fav
       JOIN restaurants r ON r.id = fav.item_id AND r.status != 'inactive'
       WHERE fav.user_id = ? AND fav.item_type = 'restaurant'
       ORDER BY fav.created_at DESC, fav.id DESC`,
    )
    .all(userId) as SavedRestaurant[];
  return { foods, restaurants };
}
