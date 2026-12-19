
import inventureService from "../services/inventureService.js";

const handleError = (res, error) => {
  console.error(error);

  const errors = {
    INVALID_TIP_INVENTURE: [
      400,
      "Tip inventure mora biti Kompletna ili Djelimična.",
    ],
    INVALID_DATA: [400, "Podaci inventure nisu ispravni."],
    EMPTY_SELECTION: [
      400,
      "Za djelimičnu inventuru morate odabrati kategorije ili artikle.",
    ],
    NO_ARTICLES_FOUND: [
      404,
      "Nije pronađen nijedan aktivan artikal za inventuru.",
    ],
    INVALID_ARTICLE_SELECTION: [
      400,
      "Jedan ili više odabranih artikala ne postoje ili nisu aktivni.",
    ],
    INVENTURA_NOT_FOUND: [404, "Inventura nije pronađena."],
  };

  const knownError = errors[error.message];

  if (knownError) {
    return res.status(knownError[0]).json({
      success: false,
      message: knownError[1],
    });
  }

  if (error.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: "Broj inventure već postoji. Pokušajte ponovo.",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Došlo je do greške na serveru.",
  });
};

const inventureController = {
  async create(req, res) {
    try {
      const inventura = await inventureService.create(
        req.body,
        req.user.korisnikId,
      );

      return res.status(201).json({
        success: true,
        message: "Inventura je uspješno kreirana.",
        data: inventura,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },


  // Dohvat svih inventura.
  async getAll(req, res) {
    try {
      const { status, datumOd, datumDo, pretraga } = req.query;

      const dozvoljeniStatusi = [
        "Nacrt",
        "U toku",
        "Završena",
        "Stornirana",
      ];

      if (status && !dozvoljeniStatusi.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan status inventure.",
        });
      }

      const datumValidan = (datum) =>
        !datum ||
        (/^\d{4}-\d{2}-\d{2}$/.test(datum) &&
          !Number.isNaN(Date.parse(`${datum}T00:00:00`)));

      if (!datumValidan(datumOd) || !datumValidan(datumDo)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan datum.",
        });
      }

      if (datumOd && datumDo && datumOd > datumDo) {
        return res.status(400).json({
          success: false,
          message: "Početni datum ne može biti nakon završnog datuma.",
        });
      }

      if (
        pretraga !== undefined &&
        (typeof pretraga !== "string" || pretraga.length > 30)
      ) {
        return res.status(400).json({
          success: false,
          message: "Neispravan pojam za pretragu.",
        });
      }

      const inventure = await inventureService.getAll({
        status,
        datumOd,
        datumDo,
        pretraga: pretraga?.trim(),
      });

      return res.status(200).json({
        success: true,
        data: inventure,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  // Dohvat detalja jedne inventure.
  async getById(req, res) {
    try {
      const inventuraId = Number(req.params.id);

      if (!Number.isSafeInteger(inventuraId) || inventuraId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID inventure.",
        });
      }

      const inventura = await inventureService.getById(inventuraId);

      return res.status(200).json({
        success: true,
        data: inventura,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

};

export default inventureController;
