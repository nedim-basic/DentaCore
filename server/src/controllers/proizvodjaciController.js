import proizvodjaciService from "../services/proizvodjaciService.js";

const isValidId = (id) => Number.isSafeInteger(Number(id)) && Number(id) > 0;

const handleError = (res, error) => {
  console.error(error);

  if (error.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: "Proizvođač s tim nazivom već postoji.",
    });
  }

  if (error.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Proizvođač nije pronađen.",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Došlo je do greške na serveru.",
  });
};

const getAll = async (req, res) => {
  try {
    const { aktivna } = req.query;

    if (aktivna !== undefined && aktivna !== "true" && aktivna !== "false") {
      return res.status(400).json({
        success: false,
        message: "Parametar aktivna mora biti true ili false.",
      });
    }

    const proizvodjaci = await proizvodjaciService.getAll(
      aktivna === undefined ? undefined : aktivna === "true",
    );

    return res.status(200).json({
      success: true,
      data: proizvodjaci,
    });
  } catch (error) {
    return handleError(res, error);
  }
};
const getById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Neispravan ID proizvođača.",
      });
    }

    const proizvodjac = await proizvodjaciService.getById(id);

    if (!proizvodjac) {
      return res.status(404).json({
        success: false,
        message: "Proizvođač nije pronađen.",
      });
    }

    return res.status(200).json({
      success: true,
      data: proizvodjac,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const create = async (req, res) => {
  try {
    const { Naziv, WebStranica, Aktivna } = req.body;

    if (typeof Naziv !== "string" || !Naziv.trim()) {
      return res.status(400).json({
        success: false,
        message: "Naziv proizvođača je obavezan.",
      });
    }

    if (Naziv.trim().length > 140) {
      return res.status(400).json({
        success: false,
        message: "Naziv može sadržavati najviše 140 znakova.",
      });
    }

    if (
      WebStranica !== undefined &&
      WebStranica !== null &&
      (typeof WebStranica !== "string" || WebStranica.length > 200)
    ) {
      return res.status(400).json({
        success: false,
        message: "Web stranica može sadržavati najviše 200 znakova.",
      });
    }

    if (Aktivna !== undefined && typeof Aktivna !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Vrijednost polja Aktivna mora biti true ili false.",
      });
    }

    const proizvodjac = await proizvodjaciService.create(req.body);

    return res.status(201).json({
      success: true,
      message: "Proizvođač je uspješno kreiran.",
      data: proizvodjac,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const update = async (req, res) => {
  try {
    const { id } = req.params;
    const { Naziv, WebStranica, Aktivna } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Neispravan ID proizvođača.",
      });
    }

    if (
      Naziv !== undefined &&
      (typeof Naziv !== "string" || !Naziv.trim() || Naziv.trim().length > 140)
    ) {
      return res.status(400).json({
        success: false,
        message: "Naziv je obavezan i može sadržavati najviše 140 znakova.",
      });
    }

    if (
      WebStranica !== undefined &&
      WebStranica !== null &&
      (typeof WebStranica !== "string" || WebStranica.length > 200)
    ) {
      return res.status(400).json({
        success: false,
        message: "Web stranica može sadržavati najviše 200 znakova.",
      });
    }

    if (Aktivna !== undefined && typeof Aktivna !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Vrijednost polja Aktivna mora biti true ili false.",
      });
    }

    const proizvodjac = await proizvodjaciService.update(id, req.body);

    return res.status(200).json({
      success: true,
      message: "Proizvođač je uspješno izmijenjen.",
      data: proizvodjac,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

const deactivate = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Neispravan ID proizvođača.",
      });
    }

    const proizvodjac = await proizvodjaciService.deactivate(id);

    return res.status(200).json({
      success: true,
      message: "Proizvođač je deaktiviran.",
      data: proizvodjac,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

export default {
  getAll,
  getById,
  create,
  update,
  deactivate,
};
