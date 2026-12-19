import {
  createMedicinskiKartoniService,
  validateAnamnesis,
  validateDiagnosis,
  validateProfile,
  validateTooth,
} from "../services/medicinskiKartoniService.js";

const service = createMedicinskiKartoniService();
const validId = (id) => Number.isSafeInteger(Number(id)) && Number(id) > 0;

const fail = (res, error) => {
  const known = {
    PACIJENT_NOT_FOUND: [404, "Pacijent nije pronađen."],
    ANAMNEZA_NOT_FOUND: [404, "Aktivna anamneza nije pronađena."],
    DIJAGNOZA_NOT_FOUND: [404, "Dijagnoza nije pronađena."],
    DIJAGNOZA_ZAPIS_NOT_FOUND: [404, "Aktivni zapis dijagnoze nije pronađen."],
  };
  if (known[error.message]) {
    return res.status(known[error.message][0]).json({
      success: false,
      message: known[error.message][1],
    });
  }
  console.error(error);
  return res.status(500).json({
    success: false,
    message: "Došlo je do greške pri radu s medicinskim kartonom.",
  });
};

const medicinskiKartoniController = {
  async getByPatient(req, res) {
    if (!validId(req.params.pacijentId)) {
      return res.status(400).json({ success: false, message: "Neispravan ID pacijenta." });
    }
    try {
      return res.json({
        success: true,
        data: await service.getByPatient(Number(req.params.pacijentId)),
      });
    } catch (error) {
      return fail(res, error);
    }
  },

  async updateProfile(req, res) {
    if (!validId(req.params.pacijentId)) {
      return res.status(400).json({ success: false, message: "Neispravan ID pacijenta." });
    }
    const validation = validateProfile(req.body);
    if (validation) return res.status(400).json({ success: false, message: validation });
    try {
      return res.json({
        success: true,
        data: await service.updateProfile(Number(req.params.pacijentId), req.body),
      });
    } catch (error) {
      return fail(res, error);
    }
  },

  async addAnamnesis(req, res) {
    if (!validId(req.params.pacijentId)) {
      return res.status(400).json({ success: false, message: "Neispravan ID pacijenta." });
    }
    const validation = validateAnamnesis(req.body);
    if (validation) return res.status(400).json({ success: false, message: validation });
    try {
      return res.status(201).json({
        success: true,
        data: await service.addAnamnesis(
          Number(req.params.pacijentId),
          req.body,
          req.user.korisnikId,
        ),
      });
    } catch (error) {
      return fail(res, error);
    }
  },

  async deactivateAnamnesis(req, res) {
    if (!validId(req.params.pacijentId) || !validId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Neispravan ID zapisa." });
    }
    try {
      return res.json({
        success: true,
        data: await service.deactivateAnamnesis(
          Number(req.params.pacijentId),
          Number(req.params.id),
          req.user.korisnikId,
          typeof req.body?.Razlog === "string" ? req.body.Razlog.trim().slice(0, 500) : null,
        ),
      });
    } catch (error) {
      return fail(res, error);
    }
  },

  async addDiagnosis(req, res) {
    if (!validId(req.params.pacijentId)) {
      return res.status(400).json({ success: false, message: "Neispravan ID pacijenta." });
    }
    const validation = validateDiagnosis(req.body);
    if (validation) return res.status(400).json({ success: false, message: validation });
    try {
      return res.status(201).json({
        success: true,
        data: await service.addDiagnosis(
          Number(req.params.pacijentId),
          { ...req.body, DijagnozaID: Number(req.body.DijagnozaID) },
          req.user.korisnikId,
        ),
      });
    } catch (error) {
      return fail(res, error);
    }
  },

  async deactivateDiagnosis(req, res) {
    if (!validId(req.params.pacijentId) || !validId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Neispravan ID zapisa." });
    }
    try {
      return res.json({
        success: true,
        data: await service.deactivateDiagnosis(
          Number(req.params.pacijentId),
          Number(req.params.id),
          req.user.korisnikId,
          typeof req.body?.Razlog === "string" ? req.body.Razlog.trim().slice(0, 500) : null,
        ),
      });
    } catch (error) {
      return fail(res, error);
    }
  },

  async saveTooth(req, res) {
    if (!validId(req.params.pacijentId)) {
      return res.status(400).json({ success: false, message: "Neispravan ID pacijenta." });
    }
    const validation = validateTooth({ ...req.body, OznakaZuba: req.params.oznaka });
    if (validation) return res.status(400).json({ success: false, message: validation });
    try {
      return res.json({
        success: true,
        data: await service.saveTooth(
          Number(req.params.pacijentId),
          { ...req.body, OznakaZuba: req.params.oznaka },
          req.user.korisnikId,
        ),
      });
    } catch (error) {
      return fail(res, error);
    }
  },
};

export default medicinskiKartoniController;
