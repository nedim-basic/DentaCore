import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createZaliheService } from "../src/services/zaliheService.js";

const artikli = [
  {
    ArtikalID: 1,
    Naziv: "Rukavice",
    Kolicina: "0",
    MinimalnaKolicina: "5",
    NabavnaCijena: "2.50",
  },
  {
    ArtikalID: 2,
    Naziv: "Maske",
    Kolicina: "3.5",
    MinimalnaKolicina: "5",
    NabavnaCijena: "1.25",
  },
  {
    ArtikalID: 3,
    Naziv: "Gaze",
    Kolicina: "8",
    MinimalnaKolicina: "5",
    NabavnaCijena: "0.75",
  },
];

describe("zaliheService.getAll", () => {
  it("normalizes numeric values and derives each stock status", async () => {
    const service = createZaliheService({
      zalihe: { findMany: async () => artikli },
    });

    const result = await service.getAll();

    assert.deepEqual(
      result.map(({ Kolicina, NabavnaCijena, StatusZalihe }) => ({
        Kolicina,
        NabavnaCijena,
        StatusZalihe,
      })),
      [
        { Kolicina: 0, NabavnaCijena: 2.5, StatusZalihe: "Nema zaliha" },
        { Kolicina: 3.5, NabavnaCijena: 1.25, StatusZalihe: "Niska zaliha" },
        { Kolicina: 8, NabavnaCijena: 0.75, StatusZalihe: "Dostupno" },
      ],
    );
  });

  it("applies category and derived-status filters", async () => {
    let query;
    const service = createZaliheService({
      zalihe: {
        findMany: async (args) => {
          query = args;
          return artikli;
        },
      },
    });

    const result = await service.getAll({
      kategorijaId: "4",
      status: "Niska zaliha",
    });

    assert.equal(query.where.KategorijaID, 4);
    assert.deepEqual(result.map(({ ArtikalID }) => ArtikalID), [2]);
  });
});
