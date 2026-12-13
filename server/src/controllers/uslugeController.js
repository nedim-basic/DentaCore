
import uslugeService from "../services/uslugeService.js";

const ALLOWED_FIELDS = [
  "Naziv",
  "Opis",
  "TrajanjeMinuta",
  "Cijena",
];

const isValidId = (id) =>
  Number.isSafeInteger(Number(id)) && Number(id) > 0;

const validateUsluga = (data, partial = false) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return "Podaci usluge nisu ispravni.";
  }

  const unknownFields = Object.keys(data).filter(
    (field) => !ALLOWED_FIELDS.includes(field),
  );

  if (unknownFields.length > 0) {
    return `Nedozvoljena polja: ${unknownFields.join(", ")}.`;
  }

  if (!partial) {
    for (const field of ["Naziv", "TrajanjeMinuta", "Cijena"]) {
      if (
        data[field] === undefined ||
        data[field] === null ||
        data[field] === ""
      ) {
        return `Polje ${field} je obavezno.`;
      }
    }
  }

  if (data.Naziv !== undefined) {
    if (
      typeof data.Naziv !== "string" ||
      !data.Naziv.trim() ||
      data.Naziv.trim().length > 120
    ) {
      return "Naziv usluge mora imati između 1 i 120 znakova.";
    }
  }

  if (data.Opis !== undefined && data.Opis !== null) {
    if (
      typeof data.Opis !== "string" ||
      data.Opis.trim().length > 300
    ) {
      return "Opis usluge može imati najviše 300 znakova.";
    }
  }

  if (data.TrajanjeMinuta !== undefined) {
    const trajanje = Number(data.TrajanjeMinuta);

    if (
      !Number.isInteger(trajanje) ||
      trajanje < 1 ||
      trajanje > 32767
    ) {
      return "Trajanje mora biti cijeli broj minuta između 1 i 32767.";
    }
  }

  if (data.Cijena !== undefined) {
    const cijenaString = String(data.Cijena).trim();
    const cijena = Number(cijenaString);

    if (
      !/^\d{1,8}(\.\d{1,2})?$/.test(cijenaString) ||
      !Number.isFinite(cijena) ||
      cijena < 0 ||
      cijena > 99999999.99
    ) {
      return "Cijena mora biti nenegativan broj, maksimalno 99999999.99 KM, sa najviše dvije decimale.";
    }
  }

  return null;
};

const handleError = (res, error) => {
  console.error(error);

  const errors = {
    USLUGA_NOT_FOUND: [
      404,
      "Usluga nije pronađena.",
    ],
    USLUGA_DUPLICATE: [
      409,
      "Usluga s tim nazivom već postoji.",
    ],
    EMPTY_UPDATE: [
      400,
      "Niste unijeli nijednu izmjenu.",
    ],
    INVALID_DATA: [
      400,
      "Podaci usluge nisu ispravni.",
    ],
    INVALID_NAZIV: [
      400,
      "Naziv usluge nije ispravan.",
    ],
    INVALID_OPIS: [
      400,
      "Opis usluge nije ispravan.",
    ],
    INVALID_TRAJANJE: [
      400,
      "Trajanje usluge nije ispravno.",
    ],
    INVALID_CIJENA: [
      400,
      "Cijena usluge nije ispravna.",
    ],
    REQUIRED_Naziv: [
      400,
      "Naziv usluge je obavezan.",
    ],
    REQUIRED_TrajanjeMinuta: [
      400,
      "Trajanje usluge je obavezno.",
    ],
    REQUIRED_Cijena: [
      400,
      "Cijena usluge je obavezna.",
    ],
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
      message: "Usluga s tim nazivom već postoji.",
    });
  }

  if (error.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Usluga nije pronađena.",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Došlo je do greške na serveru.",
  });
};

const uslugeController = {
  async getAll(req, res) {
    try {
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 10);
      const search = String(req.query.search ?? "").trim();

      const aktivne =
        req.query.aktivne === undefined
          ? undefined
          : req.query.aktivne === "true"
            ? true
            : req.query.aktivne === "false"
              ? false
              : null;

      const sortBy = req.query.sortBy || "naziv";
      const sortOrder = req.query.sortOrder === "desc" ? "desc" : "asc";

      if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Neispravni parametri paginacije.",
        });
      }

      if (aktivne === null) {
        return res.status(400).json({
          success: false,
          message: "Neispravan parametar statusa usluge.",
        });
      }

      const result = await uslugeService.getAll({
        page,
        limit,
        search,
        aktivne,
        sortBy,
        sortOrder,
      });

      return res.json({
        success: true,
        ...result,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async getById(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID usluge.",
        });
      }

      const usluga = await uslugeService.getById(
        Number(req.params.id),
      );

      if (!usluga) {
        return res.status(404).json({
          success: false,
          message: "Usluga nije pronađena.",
        });
      }

      return res.json({
        success: true,
        data: usluga,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async create(req, res) {
    try {
      const validationError = validateUsluga(req.body);

      if (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError,
        });
      }

      const data = {
        Naziv: req.body.Naziv.trim(),
        TrajanjeMinuta: Number(req.body.TrajanjeMinuta),
        Cijena: Number(req.body.Cijena),
      };

      if (req.body.Opis !== undefined) {
        data.Opis = req.body.Opis;
      }

      const usluga = await uslugeService.create(data);

      return res.status(201).json({
        success: true,
        message: "Usluga je uspješno dodana.",
        data: usluga,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async update(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID usluge.",
        });
      }

      const validationError = validateUsluga(req.body, true);

      if (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError,
        });
      }

      if (Object.keys(req.body).length === 0) {
        return res.status(400).json({
          success: false,
          message: "Niste unijeli nijednu izmjenu.",
        });
      }

      const data = {};

      if (req.body.Naziv !== undefined) {
        data.Naziv = req.body.Naziv.trim();
      }

      if (req.body.Opis !== undefined) {
        data.Opis = req.body.Opis;
      }

      if (req.body.TrajanjeMinuta !== undefined) {
        data.TrajanjeMinuta = Number(req.body.TrajanjeMinuta);
      }

      if (req.body.Cijena !== undefined) {
        data.Cijena = Number(req.body.Cijena);
      }

      const usluga = await uslugeService.update(
        Number(req.params.id),
        data,
      );

      return res.json({
        success: true,
        message: "Usluga je uspješno ažurirana.",
        data: usluga,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async deactivate(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID usluge.",
        });
      }

      const usluga = await uslugeService.deactivate(
        Number(req.params.id),
      );

      return res.json({
        success: true,
        message: "Usluga je uspješno deaktivirana.",
        data: usluga,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },
};

export default uslugeController;
