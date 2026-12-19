import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getAnalytics } from "../src/services/dashboardService.js";

describe("dashboard analytics", () => {
  it("combines operational, financial and stock data for the requested period", async () => {
    const filterCalls = [];
    const db = {
      pacijenti: {
        count: async ({ where }) => {
          filterCalls.push(where.DatumRegistracije);
          return 3;
        },
      },
      termini: {
        groupBy: async ({ where }) => {
          filterCalls.push(where.Pocetak);
          return [
            { Status: "Zakazan", _count: { _all: 4 } },
            { Status: "Završen", _count: { _all: 2 } },
          ];
        },
      },
      pregledi: {
        groupBy: async ({ where }) => {
          filterCalls.push(where.Datum);
          return [{ Status: "Završen", _count: { _all: 2 } }];
        },
      },
      placanja: {
        aggregate: async ({ where }) => {
          filterCalls.push(where.DatumPlacanja);
          return { _sum: { Iznos: 125.5 } };
        },
        findMany: async () => [
          { DatumPlacanja: new Date("2025-01-15T12:00:00.000Z"), Iznos: 25.5 },
          { DatumPlacanja: new Date("2025-02-02T12:00:00.000Z"), Iznos: 100 },
        ],
      },
      racuni: {
        aggregate: async ({ where }) => {
          filterCalls.push(where.DatumIzdavanja);
          return { _sum: { UkupanIznos: 200 }, _count: { _all: 5 } };
        },
      },
      $queryRaw: async () => [
        { NiskeZalihe: 2n, AktivniArtikli: 12n, VrijednostZaliha: 825.75 },
      ],
    };

    const from = new Date("2025-01-01T00:00:00.000Z");
    const to = new Date("2025-02-28T00:00:00.000Z");
    const endExclusive = new Date("2025-03-01T00:00:00.000Z");
    const result = await getAnalytics(db, { from, to, start: from, endExclusive });

    assert.equal(result.pacijentiNovi, 3);
    assert.equal(result.termini.ukupno, 6);
    assert.equal(result.pregledi.zavrseni, 2);
    assert.equal(result.finansije.naplaceno, 125.5);
    assert.equal(result.finansije.izdano, 200);
    assert.equal(result.zalihe.niskeZalihe, 2);
    assert.deepEqual(result.prihodPoMjesecu, [
      { mjesec: "2025-01", prihod: 25.5 },
      { mjesec: "2025-02", prihod: 100 },
    ]);
    assert.equal(filterCalls.length, 5);
    assert.ok(filterCalls.every((filter) => filter.gte === from && filter.lt === endExclusive));
  });
});
