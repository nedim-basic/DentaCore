import test from "node:test";
import assert from "node:assert/strict";

import izracunajStatusZalihe from "../src/services/zaliheStatus.js";

test("classifies zero stock separately from low stock", () => {
  assert.equal(izracunajStatusZalihe(0, 0), "Nema zaliha");
});

test("classifies stock at the minimum threshold as low stock", () => {
  assert.equal(izracunajStatusZalihe(5, 5), "Niska zaliha");
});

test("classifies stock above the minimum threshold as available", () => {
  assert.equal(izracunajStatusZalihe(6, 5), "Dostupno");
});
