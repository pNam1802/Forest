import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { config } from "./config";
import { AREAS, areaAt, coverageLabel, covers, DEFAULT_AREA, inBounds } from "./service-areas";

const hoanKiem = AREAS.find((a) => a.id === "hoan-kiem")!;
const hcmc = AREAS.find((a) => a.id === "hcmc")!;

describe("service areas (BR-063)", () => {
  it("keeps Hoàn Kiếm as the default area", () => {
    assert.equal(DEFAULT_AREA.id, "hoan-kiem");
    assert.deepEqual(DEFAULT_AREA.center, config.launchArea.center);
  });

  it("covers Hoàn Kiếm by radius", () => {
    assert.equal(covers(hoanKiem, { lat: 21.0352, lng: 105.8521 }), true); // Old Quarter
    assert.equal(covers(hoanKiem, { lat: 21.0583, lng: 105.7795 }), false); // Cầu Giấy, ~8 km away
  });

  it("covers Hồ Chí Minh City by its bounds, including outer districts", () => {
    assert.equal(covers(hcmc, { lat: 10.77257, lng: 106.69802 }), true); // Bến Thành Market
    assert.equal(covers(hcmc, { lat: 10.8231, lng: 106.6297 }), true); // Tân Bình
    assert.equal(covers(hcmc, { lat: 16.0544, lng: 108.2022 }), false); // Đà Nẵng
  });

  it("finds the area for a point", () => {
    assert.equal(areaAt({ lat: 10.76759, lng: 106.69436 }, AREAS)?.id, "hcmc");
    assert.equal(areaAt({ lat: 21.0287, lng: 105.8524 }, AREAS)?.id, "hoan-kiem");
    assert.equal(areaAt({ lat: 16.0544, lng: 108.2022 }, AREAS), null);
  });

  it("puts every landmark inside its own area", () => {
    for (const a of AREAS) {
      for (const l of a.landmarks) assert.equal(areaAt(l, AREAS)?.id, a.id, `${l.label} should be in ${a.name}`);
    }
  });

  it("uses each area's bounds for its OSM download", () => {
    for (const a of AREAS) {
      if (a.bounds) assert.deepEqual(a.bounds, a.osm.bbox);
      assert.ok(inBounds(a.center, a.osm.bbox), `${a.name} center inside its download box`);
    }
  });

  it("names the covered areas", () => {
    assert.equal(coverageLabel(AREAS), "Hoàn Kiếm, Hà Nội and Hồ Chí Minh City");
    assert.equal(coverageLabel([{ name: "A" }]), "A");
    assert.equal(coverageLabel([{ name: "A" }, { name: "B" }, { name: "C" }]), "A, B and C");
  });
});
