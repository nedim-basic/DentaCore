import terminiService from "../services/terminiService.js";

const VALID_STATUSES = [
  "Zakazan",
  "Potvrđen",
  "Završen",
  "Otkazan",
  "Nije došao",
];

const isValidId = (id) => Number.isInteger(Number(id)) && Number(id) > 0;

const isValidDateTime = (value) => {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) &&
    !Number.isNaN(new Date(value).getTime())
  );
};

const validateTermin = (data, partial = false) => {
  const requiredFields = [
    "PacijentID",
    "ZaposlenikID",
    "UslugaID",
    "Pocetak",
    "Kraj",
  ];

  if (!partial) {
    for (const field of requiredFields) {
      if (
        data[field] === undefined ||
        data[field] === null ||
        data[field] === ""
      ) {
        return `Polje ${field} je obavezno.`;
      }
    }
  }

  for (const field of ["PacijentID", "ZaposlenikID", "UslugaID"]) {
    if (
      data[field] !== undefined &&
      (!isValidId(data[field]) || !Number.isSafeInteger(Number(data[field])))
    ) {
      return `Polje ${field} mora sadržavati ispravan ID.`;
    }
  }

  for (const field of ["Pocetak", "Kraj"]) {
    if (data[field] !== undefined && !isValidDateTime(data[field])) {
      return `${field} mora biti ispravan datum i vrijeme.`;
    }
  }

  if (data.Pocetak !== undefined && data.Kraj !== undefined) {
    if (new Date(data.Pocetak) >= new Date(data.Kraj)) {
      return "Vrijeme završetka mora biti nakon vremena početka.";
    }
  }

  if (data.Status !== undefined && !VALID_STATUSES.includes(data.Status)) {
    return "Status termina nije ispravan.";
  }

  if (
    data.RazlogPosjete !== undefined &&
    data.RazlogPosjete !== null &&
    (typeof data.RazlogPosjete !== "string" || data.RazlogPosjete.length > 300)
  ) {
    return "Razlog posjete može imati najviše 300 znakova.";
  }

  if (
    data.Napomena !== undefined &&
    data.Napomena !== null &&
    (typeof data.Napomena !== "string" || data.Napomena.length > 500)
  ) {
    return "Napomena može imati najviše 500 znakova.";
  }

  return null;
};

const handleError = (res, error) => {
  console.error(error);

  const errors = {
    PACIJENT_NOT_FOUND: [404, "Pacijent nije pronađen."],
    ZAPOSLENIK_NOT_FOUND: [404, "Zaposlenik nije pronađen."],
    USLUGA_NOT_FOUND: [404, "Usluga nije pronađena."],
    TERMIN_NOT_FOUND: [404, "Termin nije pronađen."],
    EMPLOYEE_OVERLAP: [409, "Zaposlenik već ima zakazan termin u tom periodu."],
    PATIENT_OVERLAP: [409, "Pacijent već ima zakazan termin u tom periodu."],
    ZAPOSLENIK_NOT_ALLOWED: [
      400,
      "Odabrani zaposlenik ne može biti zadužen za termin. Odaberi aktivnog liječnika.",
    ],
  };

  const knownError = errors[error.code] || errors[error.message];

if (knownError) {
  return res.status(knownError[0]).json({
    success: false,
    message: knownError[1],
  });
}

  if (error.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Traženi termin nije pronađen.",
    });
  }

  if (error.code === "P2003") {
    return res.status(400).json({
      success: false,
      message: "Nije moguće povezati termin s odabranim podacima.",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Došlo je do greške na serveru.",
  });
};

const terminiController = {
  async getAll(req, res) {
    try {
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 10);
      const search = String(req.query.search ?? "").trim();
      const datum = req.query.datum;
      const status = req.query.status;
      const pacijentId = req.query.pacijentId;
      const zaposlenikId = req.query.zaposlenikId;
      const sortBy = req.query.sortBy || "datum";
      const sortOrder = req.query.sortOrder === "asc" ? "asc" : "desc";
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

      if (datum !== undefined) {
        const validDate =
          typeof datum === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(datum) &&
          !Number.isNaN(new Date(`${datum}T00:00:00.000Z`).getTime()) &&
          new Date(`${datum}T00:00:00.000Z`).toISOString().slice(0, 10) ===
            datum;

        if (!validDate) {
          return res.status(400).json({
            success: false,
            message: "Datum mora biti u formatu DD/MM/YYYY.",
          });
        }
      }

      if (status && !VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan status termina.",
        });
      }

      if (
        (pacijentId !== undefined && !isValidId(pacijentId)) ||
        (zaposlenikId !== undefined && !isValidId(zaposlenikId))
      ) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID pacijenta ili zaposlenika.",
        });
      }

      const result = await terminiService.getAll({
        page,
        limit,
        search,
        datum,
        status,
        pacijentId: pacijentId ? Number(pacijentId) : undefined,
        zaposlenikId: zaposlenikId ? Number(zaposlenikId) : undefined,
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
          message: "Neispravan ID termina.",
        });
      }

      const termin = await terminiService.getById(Number(req.params.id));

      if (!termin) {
        return res.status(404).json({
          success: false,
          message: "Termin nije pronađen.",
        });
      }

      return res.json({
        success: true,
        data: termin,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async create(req, res) {
    try {
      const validationError = validateTermin(req.body);

      if (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError,
        });
      }

      const termin = await terminiService.create({
        ...req.body,
        PacijentID: Number(req.body.PacijentID),
        ZaposlenikID: Number(req.body.ZaposlenikID),
        UslugaID: Number(req.body.UslugaID),
        Pocetak: new Date(req.body.Pocetak),
        Kraj: new Date(req.body.Kraj),
      });

      return res.status(201).json({
        success: true,
        message: "Termin je uspješno zakazan.",
        data: termin,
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
          message: "Neispravan ID termina.",
        });
      }

      const validationError = validateTermin(req.body, true);

      if (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError,
        });
      }

      const data = { ...req.body };

      for (const field of ["PacijentID", "ZaposlenikID", "UslugaID"]) {
        if (data[field] !== undefined) {
          data[field] = Number(data[field]);
        }
      }

      for (const field of ["Pocetak", "Kraj"]) {
        if (data[field] !== undefined) {
          data[field] = new Date(data[field]);
        }
      }

      const termin = await terminiService.update(Number(req.params.id), data);

      return res.json({
        success: true,
        message: "Termin je uspješno ažuriran.",
        data: termin,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async getFormOptions(req, res) {
    try {
      const options = await terminiService.getFormOptions();

      return res.json({
        success: true,
        data: options,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async updateStatus(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID termina.",
        });
      }

      const { status } = req.body;

      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Status termina nije ispravan.",
        });
      }

      const termin = await terminiService.updateStatus(
        Number(req.params.id),
        status,
      );

      return res.json({
        success: true,
        message: "Status termina je uspješno promijenjen.",
        data: termin,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async cancel(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID termina.",
        });
      }

      const termin = await terminiService.cancel(Number(req.params.id));

      return res.json({
        success: true,
        message: "Termin je uspješno otkazan.",
        data: termin,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },
};

export default terminiController;
