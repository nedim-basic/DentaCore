import preglediService from "../services/preglediService.js";

const isValidId = (id) =>
  Number.isSafeInteger(Number(id)) && Number(id) > 0;

const ERROR_MAP = {
  PREGLED_NOT_FOUND: [404, "Pregled nije pronađen."],
  PACIJENT_NOT_FOUND: [404, "Pacijent nije pronađen."],
  ZAPOSLENIK_NOT_FOUND: [404, "Zaposlenik nije pronađen."],
  TERMIN_NOT_FOUND: [404, "Termin nije pronađen."],
  USLUGA_NOT_FOUND: [404, "Usluga nije pronađena."],
  INVALID_DATA: [400, "Podaci nisu ispravni."],
  INVALID_PACIJENT: [400, "Pacijent je obavezan."],
  INVALID_ZAPOSLENIK: [400, "Stomatolog je obavezan."],
  INVALID_TERMIN: [400, "ID termina nije ispravan."],
  INVALID_USLUGA: [400, "Usluga je obavezna."],
  INVALID_CIJENA: [400, "Cijena tretmana mora biti nenegativan broj."],
  INVALID_DATE: [400, "Datum nije ispravan."],
  INVALID_DATE_RANGE: [
    400,
    "Početni datum ne može biti poslije završnog datuma.",
  ],
  PREGLED_CANCELLED: [409, "Pregled je storniran."],
  PREGLED_ALREADY_CANCELLED: [409, "Pregled je već storniran."],
  CANNOT_CANCEL_WITH_INVOICE: [
    409,
    "Nije moguće stornirati pregled koji ima aktivan račun.",
  ],
};

const handleError = (res, error) => {
  console.error(error);

  const mapped = ERROR_MAP[error.message];
  if (mapped) {
    return res.status(mapped[0]).json({
      success: false,
      message: mapped[1],
    });
  }

  return res.status(500).json({
    success: false,
    message: "Došlo je do greške na serveru.",
  });
};

export const createPreglediController = (service = preglediService) => ({
  getAll: async (req, res) => {
    try {
      const {
        page = 1,
        limit = 10,
        search = "",
        status = "",
        from = "",
        to = "",
      } = req.query;

      const result = await service.getAll({
        page,
        limit,
        search,
        status,
        from,
        to,
      });

      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      handleError(res, error);
    }
  },

  getLookups: async (req, res) => {
    try {
      const data = await service.getLookups();
      res.json({ success: true, data });
    } catch (error) {
      handleError(res, error);
    }
  },

  getById: async (req, res) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: "ID pregleda nije ispravan.",
        });
      }

      const data = await service.getById(id);
      res.json({ success: true, data });
    } catch (error) {
      handleError(res, error);
    }
  },

  create: async (req, res) => {
    try {
      const data = await service.create(req.body);
      res.status(201).json({
        success: true,
        message: "Pregled je uspješno kreiran.",
        data,
      });
    } catch (error) {
      handleError(res, error);
    }
  },

  addTretman: async (req, res) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: "ID pregleda nije ispravan.",
        });
      }

      const data = await service.addTretman(id, req.body);
      res.status(201).json({
        success: true,
        message: "Tretman je uspješno dodan.",
        data,
      });
    } catch (error) {
      handleError(res, error);
    }
  },

  finish: async (req, res) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: "ID pregleda nije ispravan.",
        });
      }

      const data = await service.finishPregled(
        id,
        req.body?.NapomenaStomatologa,
      );
      res.json({
        success: true,
        message: "Pregled je uspješno završen.",
        data,
      });
    } catch (error) {
      handleError(res, error);
    }
  },

  cancel: async (req, res) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: "ID pregleda nije ispravan.",
        });
      }

      const data = await service.cancelPregled(
        id,
        req.body?.RazlogStorniranja,
      );
      res.json({
        success: true,
        message: "Pregled je uspješno storniran.",
        data,
      });
    } catch (error) {
      handleError(res, error);
    }
  },
});

export default createPreglediController();
