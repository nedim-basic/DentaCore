import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createZaposleniciService,
  validateEmployeeData,
  validateShiftData,
} from "../src/services/zaposleniciService.js";

const employee = { ZaposlenikID: 4, Aktivan: true };

describe("zaposleniciService validation", () => {
  it("requires the staff details and validates e-mail/date fields", () => {
    assert.match(validateEmployeeData({ Ime: "A", Prezime: "B" }), /Pozicija/);
    assert.match(
      validateEmployeeData({
        Ime: "A",
        Prezime: "B",
        Pozicija: "Doktor",
        DatumZaposlenja: "2025-02-30",
      }),
      /Datum zaposlenja/,
    );
    assert.equal(
      validateEmployeeData({
        Ime: "A",
        Prezime: "B",
        Pozicija: "Doktor",
        DatumZaposlenja: "2025-02-28",
        Email: "bad-address",
      }),
      "E-mail adresa nije ispravna.",
    );
  });

  it("rejects malformed or non-positive shift ranges", () => {
    assert.match(validateShiftData({
      ZaposlenikID: 4,
      Datum: "2025-02-28",
      Pocetak: "09:00",
      Kraj: "09:00",
    }), /Vrijeme smjene/);
    assert.equal(validateShiftData({
      ZaposlenikID: "4",
      Datum: "2025-02-28",
      Pocetak: "09:00",
      Kraj: "17:00",
    }), null);
  });
});

describe("zaposleniciService.saveShift", () => {
  const makeService = ({ overlap = null, active = true } = {}) => {
    const calls = {};
    const db = {
      $transaction: async (callback) => callback(db),
      zaposlenici: {
        findUnique: async () => ({ ...employee, Aktivan: active }),
      },
      smjene: {
        findFirst: async (query) => {
          calls.overlapQuery = query;
          return overlap;
        },
        create: async ({ data }) => {
          calls.created = data;
          return { SmjenaID: 1, ...data };
        },
        update: async ({ where, data }) => ({ ...where, ...data }),
      },
    };
    return { service: createZaposleniciService(db), calls };
  };

  it("creates a shift after checking for employee overlap", async () => {
    const { service, calls } = makeService();
    const result = await service.saveShift({
      ZaposlenikID: 4,
      Datum: "2025-02-28",
      Pocetak: "09:00",
      Kraj: "17:00",
      Napomena: "Dnevna smjena",
    });

    assert.equal(result.SmjenaID, 1);
    assert.equal(calls.overlapQuery.where.ZaposlenikID, 4);
    assert.equal(calls.created.Pocetak.toISOString(), "1970-01-01T09:00:00.000Z");
    assert.equal(calls.created.Napomena, "Dnevna smjena");
  });

  it("rejects overlapping shifts and inactive employees", async () => {
    const overlap = makeService({ overlap: { SmjenaID: 7 } }).service;
    await assert.rejects(
      overlap.saveShift({ ZaposlenikID: 4, Datum: "2025-02-28", Pocetak: "09:00", Kraj: "17:00" }),
      /SMJENA_OVERLAP/,
    );

    const inactive = makeService({ active: false }).service;
    await assert.rejects(
      inactive.saveShift({ ZaposlenikID: 4, Datum: "2025-02-28", Pocetak: "09:00", Kraj: "17:00" }),
      /ZAPOSLENIK_INAKTIVAN/,
    );
  });
});
