"use server";

// Save / unsave server action (US-017). Checks the session on the server
// (BR-057) and only ever touches the signed-in user's own favorites (BR-058).

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/user-session";
import { addFavorite, FavoriteError, isFavoriteType, removeFavorite } from "@/lib/favorites";

export type SaveResult = { ok: true; saved: boolean } | { ok: false; signIn?: boolean; error: string };

export async function setFavoriteAction(type: string, itemId: number, save: boolean): Promise<SaveResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, signIn: true, error: "Sign in to save favorites." };
  if (!isFavoriteType(type) || !Number.isInteger(itemId) || itemId <= 0) return { ok: false, error: "Invalid item." };
  try {
    if (save) addFavorite(user.id, type, itemId);
    else removeFavorite(user.id, type, itemId);
  } catch (err) {
    if (err instanceof FavoriteError) return { ok: false, error: err.message };
    console.error("[favorites]", err);
    return { ok: false, error: "Could not update your favorites. Please try again." };
  }
  revalidatePath("/account");
  return { ok: true, saved: save };
}
