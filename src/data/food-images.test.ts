import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { FOODS } from "./catalog";
import { FOOD_IMAGES } from "./food-images";
import { slugify } from "@/lib/text";

const FREE_LICENSES = /^(CC0|Public domain|CC BY(-SA)? \d\.\d)$/;

describe("food images (issue #9, BR-006)", () => {
  const slugs = new Set(FOODS.map((f) => slugify(f.name)));

  it("each image belongs to a catalog food, at most once", () => {
    const seen = new Set<string>();
    for (const img of FOOD_IMAGES) {
      assert.ok(slugs.has(img.slug), `no catalog food for image slug ${img.slug}`);
      assert.ok(!seen.has(img.slug), `duplicate image for ${img.slug}`);
      seen.add(img.slug);
    }
  });

  it("each image file exists in public/ and is small", () => {
    for (const img of FOOD_IMAGES) {
      const path = join(process.cwd(), "public", img.file);
      assert.ok(existsSync(path), `missing file ${img.file}`);
      assert.ok(statSync(path).size < 80 * 1024, `${img.file} is over 80 KB`);
    }
  });

  it("each image has alt text, an author, a free license and a source", () => {
    for (const img of FOOD_IMAGES) {
      assert.ok(img.alt.length >= 10, `alt text too short for ${img.slug}`);
      assert.ok(img.author && !/unknown|no machine-readable/i.test(img.author), `author missing for ${img.slug}`);
      assert.match(img.license, FREE_LICENSES, `unexpected license for ${img.slug}`);
      if (img.license.startsWith("CC BY")) assert.ok(img.licenseUrl, `license link missing for ${img.slug}`);
      assert.match(img.sourceUrl, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    }
  });
});
