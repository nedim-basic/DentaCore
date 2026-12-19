import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createMedicinskiKartoniService,
  validateAnamnesis,
  validateDiagnosis,
  validateProfile,
  validateTooth,
} from "../src/services/medicinskiKartoniService.js";

describe("medicinski kartoni validation", () => {
  it("accepts valid overview data and rejects unknown or oversized fields", () => {
    assert.equal(validateProfile({ KrvnaGrupa: "A+", Alergije: "Lateks" }), null);
    assert.match(validateProfile({ KrvnaGrupa: "X" }), /Krvna grupa/);
    assert.match(validateProfile({ Admin: true }), /nedozvoljena polja/);
    assert.match(validateProfile({ Alergije: "x".repeat(501) }), /Alergije/);
  });

  it("validates anamnesis, FDI tooth identifiers and tooth-state dates", () => {
    assert.equal(validateAnamnesis({ Vrsta: "Alergija", Naslov: "Penicilin" }), null);
    assert.match(validateAnamnesis({ Vrsta: "", Naslov: "Naslov" }), /Vrsta/);
    assert.match(validateDiagnosis({ DijagnozaID: 2, ZubOznaka: "19" }), /Oznaka zuba/);
    assert.equal(
      validateTooth({
        OznakaZuba: "26",
        Status: "Karijes",
        DatumPregleda: "2025-02-28",
      }),
      null,
    );
    assert.match(
      validateTooth({
        OznakaZuba: "26",
        Status: "Karijes",
        DatumPregleda: "2025-02-30",
      }),
      /Datum pregleda/,
    );
  });
});

describe("medicinski kartoni audit history", () => {
  it("records the user and previous/new values when a tooth status is changed", async () => {
    const auditRows = [];
    const db = {
      pacijenti: { findUnique: async () => ({ PacijentID: 9 }) },
      $transaction: async (callback) => callback(db),
      stanjeZuba: {
        findFirst: async () => ({
          StanjeZubaID: 17,
          Status: "Zdrav",
          Napomena: null,
        }),
        update: async ({ where, data }) => ({ ...where, ...data }),
      },
      historijaStanjaZuba: {
        create: async ({ data }) => {
          auditRows.push(data);
          return data;
        },
      },
    };
    const service = createMedicinskiKartoniService(db);

    await service.saveTooth(
      9,
      {
        OznakaZuba: "26",
        Status: "Karijes",
        DatumPregleda: "2025-02-28",
      },
      3,
    );

    assert.equal(auditRows.length, 1);
    assert.equal(auditRows[0].KorisnikID, 3);
    assert.equal(auditRows[0].StariStatus, "Zdrav");
    assert.equal(auditRows[0].NoviStatus, "Karijes");
  });

  it("creates an anamnesis and its audit event in one transaction", async () => {
    const createdAudit = [];
    const db = {
      pacijenti: { findUnique: async () => ({ PacijentID: 9 }) },
      $transaction: async (callback) => callback(db),
      medicinskiKartoni: {
        upsert: async () => ({ KartonID: 6 }),
      },
      anamneze: {
        create: async ({ data }) => ({ AnamnezaID: 11, ...data }),
      },
      historijaAnamneze: {
        create: async ({ data }) => {
          createdAudit.push(data);
          return data;
        },
      },
    };
    const service = createMedicinskiKartoniService(db);

    const result = await service.addAnamnesis(
      9,
      { Vrsta: "Alergija", Naslov: "Lateks", Opis: "Reakcija na lateks" },
      3,
    );

    assert.equal(result.KartonID, 6);
    assert.equal(createdAudit[0].AnamnezaID, 11);
    assert.equal(createdAudit[0].KorisnikID, 3);
    assert.equal(createdAudit[0].Akcija, "Kreiranje");
  });
});
