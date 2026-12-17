import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { describeArea, movedEnough, nearestLandmark } from "./area";

describe("describeArea (US-013)", () => {
  it("names a point by the nearest landmark", () => {
    assert.equal(describeArea({ lat: 21.0287, lng: 105.8524 }), "Map area at Hoàn Kiếm Lake");
    assert.match(describeArea({ lat: 21.0365, lng: 105.8495 }), /^Map area near Đồng Xuân Market \(\d+ m away\)$/);
  });
  it("falls back to coordinates far from every landmark", () => {
    assert.equal(describeArea({ lat: 10.7769, lng: 106.7009 }), "Map area at 10.7769, 106.7009");
  });
  it("finds the nearest landmark", () => {
    assert.equal(nearestLandmark({ lat: 21.0243, lng: 105.8576 })?.label, "Hà Nội Opera House");
  });
});

describe("movedEnough", () => {
  const c = { lat: 21.0287, lng: 105.8524 };
  it("ignores small moves", () => {
    assert.equal(movedEnough(c, { lat: 21.0292, lng: 105.8524 }, 3), false); // ~55 m
  });
  it("needs at least a fifth of the radius", () => {
    // ~440 m: enough for 1 km, not for 3 km (600 m needed)
    const p = { lat: 21.0327, lng: 105.8524 };
    assert.equal(movedEnough(c, p, 1), true);
    assert.equal(movedEnough(c, p, 3), false);
  });
});
