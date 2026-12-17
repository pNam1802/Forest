"use client";

// Random food picker (US-008, BR-031 to BR-035).

import Link from "next/link";
import { useState } from "react";
import { config } from "@/lib/config";
import { pushRecent } from "@/lib/random";
import type { Category, Food } from "@/lib/queries";
import { FoodThumb } from "./FoodCard";

type State =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ok"; food: Food; n: number }
  | { kind: "empty" }
  | { kind: "error"; message: string };

const KEY = "fn:recent-picks";

function readRecent(): number[] {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function RandomPicker({ categories }: { categories: Category[] }) {
  const [category, setCategory] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  async function pick() {
    setState({ kind: "loading" });
    try {
      const p = new URLSearchParams({ recent: readRecent().join(",") });
      if (category) p.set("category", category);
      const res = await fetch(`/api/random?${p}`);
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error ?? "Could not pick a dish.");
      if (!body.food) {
        setState({ kind: "empty" });
        return;
      }
      sessionStorage.setItem(KEY, JSON.stringify(pushRecent(readRecent(), body.food.id, config.random.recentHistorySize)));
      setState((s) => ({ kind: "ok", food: body.food, n: s.kind === "ok" ? s.n + 1 : 1 }));
    } catch (err) {
      // fetch() rejects with a TypeError when the network is down.
      const message =
        err instanceof TypeError
          ? "Could not reach Food Nearby. Check your internet connection and try again."
          : err instanceof Error
            ? err.message
            : "Could not pick a dish.";
      setState({ kind: "error", message });
    }
  }

  return (
    <div className="picker stack">
      <div>
        <h1>Can&apos;t decide what to eat?</h1>
        <p className="muted">We&apos;ll pick a dish for you. Narrow it down by category if you like.</p>
      </div>

      <div className="chips" style={{ justifyContent: "center" }} role="group" aria-label="Category">
        <button type="button" className={`chip ${!category ? "active" : ""}`} aria-pressed={!category} onClick={() => setCategory("")}>
          Anything
        </button>
        {categories.map((c) => (
          <button
            key={c.slug}
            type="button"
            className={`chip ${category === c.slug ? "active" : ""}`}
            aria-pressed={category === c.slug}
            onClick={() => setCategory(c.slug)}
          >
            <span aria-hidden>{c.emoji}</span> {c.name}
          </button>
        ))}
      </div>

      <div aria-live="polite">
        {state.kind === "idle" && (
          <button type="button" className="btn btn-primary btn-lg" onClick={pick}>
            🎲 Pick for me
          </button>
        )}

        {state.kind === "loading" && (
          <div className="card picker-result">
            <div className="skeleton" style={{ width: 96, height: 96, margin: "0 auto 1rem", borderRadius: 18 }} />
            <div className="skeleton" style={{ width: 180, height: 24, margin: "0 auto" }} />
            <span className="sr-only">Picking a dish…</span>
          </div>
        )}

        {state.kind === "ok" && (
          <div className="card picker-result pop" key={state.n}>
            <FoodThumb food={state.food} large />
            <div className="small muted">How about…</div>
            <h2 style={{ fontSize: "1.8rem" }}>{state.food.name}</h2>
            <p className="muted small">{state.food.categoryName}</p>
            {state.food.description && <p>{state.food.description}</p>}
            <div className="picker-actions">
              <Link href={`/restaurants?food=${state.food.slug}`} className="btn btn-primary">
                📍 Find places nearby
              </Link>
              <Link href={`/foods/${state.food.slug}`} className="btn">
                View details
              </Link>
              <button type="button" className="btn" onClick={pick}>
                🎲 Pick another
              </button>
            </div>
          </div>
        )}

        {state.kind === "empty" && (
          <div className="card empty">
            <div className="empty-icon" aria-hidden>🤷</div>
            <p>
              <strong>No dishes match this category.</strong>
            </p>
            <button type="button" className="btn" onClick={() => setCategory("")}>
              Clear the category
            </button>
          </div>
        )}

        {state.kind === "error" && (
          <div className="notice notice-error" role="alert">
            <p>{state.message}</p>
            <button type="button" className="btn btn-sm" onClick={pick}>
              Try again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
