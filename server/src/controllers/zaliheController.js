import zaliheService from "../services/zaliheService.js";

const isValidId = (id) => Number.isSafeInteger(Number(id)) && Number(id) > 0;

const handleError = (res, error) => {
  console.error(error);

  const errors = {
    ARTIKAL_NOT_FOUND: [404, "Artikal nije pronađen."],
    PAKOVANJE_NOT_FOUND: [404, "Pakovanje nije pronađeno."],
    PAKOVANJE_DUPLICATE: [
      409,
      "Pakovanje s tim nazivom već postoji za ovaj artikal.",
    ],
    PAKOVANJE_ALREADY_USED: [
      409,
      "Faktor konverzije nije moguće promijeniti jer je pakovanje korišteno u potvrđenoj nabavci.",
    ],
    INVALID_DATA: [400, "Podaci pakovanja nisu ispravni."],
    INVALID_NAZIV: [400, "Naziv pakovanja mora imati između 1 i 80 znakova."],
    INVALID_FAKTOR: [400, "Faktor konverzije mora biti broj veći od nule."],
    INVALID_PROIZVODJAC_ID: [400, "Neispravan ID proizvođača."],
    PROIZVODJAC_NOT_FOUND: [404, "Proizvođač nije pronađen."],
    PROIZVODJAC_NEAKTIVAN: [
      400,
      "Nije moguće povezati deaktiviranog proizvođača.",
    ],
    EMPTY_UPDATE: [400, "Niste unijeli nijednu izmjenu."],
    INVALID_RAZLOG: [400, "Razlog deaktiviranja nije ispravan."],
  };

  const knownError = errors[error.message] || errors[error.code];
  if (knownError) {
    return res.status(knownError[0]).json({
      success: false,
      message: knownError[1],
    });
  }

  if (error.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: "Pakovanje s tim nazivom već postoji za ovaj artikal.",
    });
  }

  if (error.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Traženi zapis nije pronađen.",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Došlo je do greške na serveru.",
  });
};

const zaliheController = {
  async getOpcijeIzmjene(req, res) {
    try {
      const opcije = await zaliheService.getOpcijeIzmjene();

      return res.status(200).json({
        success: true,
        data: opcije,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async update(req, res) {
    try {
      const artikalId = Number(req.params.id);

      if (!Number.isSafeInteger(artikalId) || artikalId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID artikla.",
        });
      }

      const artikal = await zaliheService.updateArtikal(
        artikalId,
        req.body,
        req.user.korisnikId,
      );

      return res.status(200).json({
        success: true,
        message: "Podaci artikla su uspješno izmijenjeni.",
        data: artikal,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  // Dohvat prometa zaliha.
  async getPromet(req, res) {
    try {
      const { artikalId, tip, datumOd, datumDo } = req.query;

      if (artikalId !== undefined && !isValidId(artikalId)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID artikla.",
        });
      }

      const dozvoljeniTipovi = ["Prijem", "Otpis", "Korekcija"];

      if (tip !== undefined && !dozvoljeniTipovi.includes(tip)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan tip prometa.",
        });
      }

      if (
        datumOd !== undefined &&
        (Number.isNaN(Date.parse(datumOd)) ||
          !/^\d{4}-\d{2}-\d{2}$/.test(datumOd))
      ) {
        return res.status(400).json({
          success: false,
          message: "Neispravan početni datum.",
        });
      }

      if (
        datumDo !== undefined &&
        (Number.isNaN(Date.parse(datumDo)) ||
          !/^\d{4}-\d{2}-\d{2}$/.test(datumDo))
      ) {
        return res.status(400).json({
          success: false,
          message: "Neispravan završni datum.",
        });
      }

      if (datumOd && datumDo && datumOd > datumDo) {
        return res.status(400).json({
          success: false,
          message: "Početni datum ne može biti nakon završnog datuma.",
        });
      }

      const promet = await zaliheService.getPromet({
        artikalId,
        tip,
        datumOd,
        datumDo,
      });

      return res.status(200).json({
        success: true,
        data: promet,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  // Dohvat svih aktivnih artikala.
  async getAll(req, res) {
    try {
      const { kategorijaId, status } = req.query;

      if (kategorijaId !== undefined && !isValidId(kategorijaId)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID kategorije.",
        });
      }

      const dozvoljeniStatusi = ["Dostupno", "Niska zaliha", "Nema zaliha"];

      if (status !== undefined && !dozvoljeniStatusi.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan status zalihe.",
        });
      }
      const artikli = await zaliheService.getAll({
        kategorijaId,
        status,
      });

      return res.json({
        success: true,
        data: artikli,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  // Dohvat jednog artikla.
  async getById(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID artikla.",
        });
      }

      const artikal = await zaliheService.getById(Number(req.params.id));

      return res.json({
        success: true,
        data: artikal,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },
  // Dohvat historije promjena artikla.
  async getHistorija(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID artikla.",
        });
      }

      const historija = await zaliheService.getHistorija(Number(req.params.id));

      return res.json({
        success: true,
        data: historija,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },
  async getPakovanja(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID artikla.",
        });
      }

      const pakovanja = await zaliheService.getPakovanja(Number(req.params.id));

      return res.json({
        success: true,
        data: pakovanja,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async createPakovanje(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID artikla.",
        });
      }

      const pakovanje = await zaliheService.createPakovanje(
        Number(req.params.id),
        req.body,
        req.user.korisnikId,
      );

      return res.status(201).json({
        success: true,
        message: "Pakovanje je uspješno dodano.",
        data: pakovanje,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async updatePakovanje(req, res) {
    try {
      if (!isValidId(req.params.id) || !isValidId(req.params.pakovanjeId)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID artikla ili pakovanja.",
        });
      }

      const pakovanje = await zaliheService.updatePakovanje(
        Number(req.params.id),
        Number(req.params.pakovanjeId),
        req.body,
        req.user.korisnikId,
      );

      return res.json({
        success: true,
        message: "Pakovanje je uspješno ažurirano.",
        data: pakovanje,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async deactivatePakovanje(req, res) {
    try {
      if (!isValidId(req.params.id) || !isValidId(req.params.pakovanjeId)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID artikla ili pakovanja.",
        });
      }

      const pakovanje = await zaliheService.deactivatePakovanje(
        Number(req.params.id),
        Number(req.params.pakovanjeId),
        req.body?.Razlog,
        req.user.korisnikId,
      );

      return res.json({
        success: true,
        message: "Pakovanje je uspješno deaktivirano.",
        data: pakovanje,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },
};

export default zaliheController;
