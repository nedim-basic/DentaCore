import korisniciService from "../services/korisniciService.js";

const isValidId = (id) => Number.isInteger(Number(id)) && Number(id) > 0;

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const validateUser = (data, partial = false) => {
  if (!partial) {
    const required = ["KorisnickoIme", "Email", "Lozinka", "UlogaIDs"];

    for (const field of required) {
      if (
        data[field] === undefined ||
        data[field] === null ||
        data[field] === ""
      ) {
        return `Polje ${field} je obavezno.`;
      }
    }
  }

  if (
    data.KorisnickoIme !== undefined &&
    (typeof data.KorisnickoIme !== "string" ||
      data.KorisnickoIme.trim().length < 3 ||
      data.KorisnickoIme.length > 60)
  ) {
    return "Korisničko ime mora imati od 3 do 60 znakova.";
  }

  if (
    data.Email !== undefined &&
    (typeof data.Email !== "string" ||
      data.Email.length > 120 ||
      !isValidEmail(data.Email))
  ) {
    return "E-mail adresa nije ispravna.";
  }

  if (
    data.Lozinka !== undefined &&
    (typeof data.Lozinka !== "string" ||
      data.Lozinka.length < 8 ||
      data.Lozinka.length > 100)
  ) {
    return "Lozinka mora imati od 8 do 100 znakova.";
  }

  if (data.UlogaIDs !== undefined) {
    if (
      !Array.isArray(data.UlogaIDs) ||
      data.UlogaIDs.length === 0 ||
      !data.UlogaIDs.every((id) => Number.isInteger(id) && id > 0) ||
      new Set(data.UlogaIDs).size !== data.UlogaIDs.length
    ) {
      return "Morate odabrati najmanje jednu ispravnu ulogu.";
    }
  }

  if (
    data.ZaposlenikID !== undefined &&
    data.ZaposlenikID !== null &&
    (!Number.isInteger(data.ZaposlenikID) || data.ZaposlenikID <= 0)
  ) {
    return "Neispravan ID zaposlenika.";
  }

  return null;
};

const handleError = (res, error) => {
  console.error(error);

  if (error.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: "Korisničko ime ili e-mail već postoje.",
    });
  }

  if (error.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Korisnik nije pronađen.",
    });
  }

  if (error.code === "P2003") {
    return res.status(400).json({
      success: false,
      message: "Odabrani zaposlenik ili uloga ne postoje.",
    });
  }

  if (error.message === "Korisnik ne postoji.") {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }

  if (
    error.message === "Neispravan format dopuštenja." ||
    error.message === "Neispravni podaci o dopuštenjima." ||
    error.message === "Dopuštenje je poslano više puta."
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
  if (error.message === "Uloga ne postoji.") {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }

  if (
    error.message === "Neispravan format dopuštenja uloge." ||
    error.message === "Neispravni ID-jevi dopuštenja." ||
    error.message === "Dopuštenje je poslano više puta." ||
    error.message.startsWith("Dopuštenje ID ")
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
  if (
  error.message === "Neispravan format korisnika." ||
  error.message === "Neispravni ID-jevi korisnika." ||
  error.message.startsWith("Korisnik ID ") ||
  error.message.startsWith("Korisniku ID ")
) {
  return res.status(400).json({
    success: false,
    message: error.message,
  });
}
  return res.status(500).json({
    success: false,
    message: "Došlo je do greške na serveru.",
  });
};

const korisniciController = {
  async getAll(req, res) {
    try {
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 10);
      const search = String(req.query.search ?? "").trim();
      const aktivni = req.query.aktivni !== "false";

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

      const result = await korisniciService.getAll({
        search,
        page,
        limit,
        aktivni,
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
          message: "Neispravan ID korisnika.",
        });
      }

      const korisnik = await korisniciService.getById(Number(req.params.id));

      if (!korisnik) {
        return res.status(404).json({
          success: false,
          message: "Korisnik nije pronađen.",
        });
      }

      return res.json({
        success: true,
        data: korisnik,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async create(req, res) {
    try {
      const validationError = validateUser(req.body);

      if (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError,
        });
      }

      const korisnik = await korisniciService.create(req.body);

      return res.status(201).json({
        success: true,
        message: "Korisnik je uspješno kreiran.",
        data: korisnik,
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
          message: "Neispravan ID korisnika.",
        });
      }

      const validationError = validateUser(req.body, true);

      if (validationError) {
        return res.status(400).json({
          success: false,
          message: validationError,
        });
      }

      const korisnik = await korisniciService.update(
        Number(req.params.id),
        req.body,
      );

      return res.json({
        success: true,
        message: "Korisnik je uspješno ažuriran.",
        data: korisnik,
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
          message: "Neispravan ID korisnika.",
        });
      }

      if (Number(req.params.id) === req.user.korisnikId) {
        return res.status(400).json({
          success: false,
          message: "Ne možete deaktivirati vlastiti nalog.",
        });
      }

      const korisnik = await korisniciService.deactivate(Number(req.params.id));

      return res.json({
        success: true,
        message: "Korisnik je uspješno deaktiviran.",
        data: korisnik,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async getDopustenja(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID korisnika.",
        });
      }

      const result = await korisniciService.getDopustenja(
        Number(req.params.id),
      );

      if (!result) {
        return res.status(404).json({
          success: false,
          message: "Korisnik nije pronađen.",
        });
      }

      return res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  async updateDopustenja(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID korisnika.",
        });
      }

      if (!Array.isArray(req.body?.dopustenja)) {
        return res.status(400).json({
          success: false,
          message: "Dopuštenja moraju biti u obliku niza.",
        });
      }

      const isValid = req.body.dopustenja.every(
        (item) =>
          item &&
          Number.isInteger(item.DopustenjeID) &&
          item.DopustenjeID > 0 &&
          (item.Dozvoljeno === true ||
            item.Dozvoljeno === false ||
            item.Dozvoljeno === null),
      );

      if (!isValid) {
        return res.status(400).json({
          success: false,
          message: "Podaci o dopuštenjima nisu ispravni.",
        });
      }

      const result = await korisniciService.updateDopustenja(
        Number(req.params.id),
        req.body.dopustenja,
        req.user.korisnikId,
      );

      return res.json({
        success: true,
        message: "Individualna dopuštenja su uspješno ažurirana.",
        data: result,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },
  async getAllUloge(req, res) {
    try {
      const uloge = await korisniciService.getAllUloge();

      return res.json({
        success: true,
        data: uloge,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },


  // Pregled korisnika određene uloge.
  async getKorisniciUloge(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID uloge.",
        });
      }

      const result = await korisniciService.getKorisniciUloge(
        Number(req.params.id)
      );

      if (!result) {
        return res.status(404).json({
          success: false,
          message: "Uloga nije pronađena.",
        });
      }

      return res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  // Dodjela i uklanjanje korisnika iz određene uloge.
  async updateKorisniciUloge(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID uloge.",
        });
      }

      const { korisnikIDs } = req.body ?? {};

      if (
        !Array.isArray(korisnikIDs) ||
        !korisnikIDs.every(
          (id) => Number.isInteger(id) && id > 0
        ) ||
        new Set(korisnikIDs).size !== korisnikIDs.length
      ) {
        return res.status(400).json({
          success: false,
          message: "Morate poslati ispravne ID-jeve korisnika.",
        });
      }

      const result = await korisniciService.updateKorisniciUloge(
        Number(req.params.id),
        korisnikIDs
      );

      return res.json({
        success: true,
        message: "Korisnici uloge su uspješno ažurirani.",
        data: result,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  // Pregled svih dopuštenja određene uloge.
  async getDopustenjaUloge(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID uloge.",
        });
      }

      const result = await korisniciService.getDopustenjaUloge(
        Number(req.params.id),
      );

      if (!result) {
        return res.status(404).json({
          success: false,
          message: "Uloga nije pronađena.",
        });
      }

      return res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  // Izmjena dopuštenja određene uloge.
  async updateDopustenjaUloge(req, res) {
    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Neispravan ID uloge.",
        });
      }

      const { dopustenja } = req.body ?? {};

      if (
        !Array.isArray(dopustenja) ||
        !dopustenja.every((id) => Number.isInteger(id) && id > 0) ||
        new Set(dopustenja).size !== dopustenja.length
      ) {
        return res.status(400).json({
          success: false,
          message: "Dopuštenja moraju biti niz ispravnih ID vrijednosti.",
        });
      }

      const result = await korisniciService.updateDopustenjaUloge(
        Number(req.params.id),
        dopustenja,
      );

      return res.json({
        success: true,
        message: "Dopuštenja uloge su uspješno ažurirana.",
        data: result,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },
};

export default korisniciController;
