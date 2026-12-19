import {
  createZaposleniciService,
  validateEmployeeData,
  validateShiftData,
} from "../services/zaposleniciService.js";

const service = createZaposleniciService();
const validId = (id) => Number.isSafeInteger(Number(id)) && Number(id) > 0;
const validDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

const fail = (res, error) => {
  if (error.message === "ZAPOSLENIK_NOT_FOUND") {
    return res.status(404).json({ success: false, message: "Zaposlenik nije pronađen." });
  }
  if (error.message === "ZAPOSLENIK_INAKTIVAN") {
    return res.status(409).json({ success: false, message: "Smjena se ne može dodijeliti neaktivnom zaposleniku." });
  }
  if (error.message === "SMJENA_OVERLAP") {
    return res.status(409).json({ success: false, message: "Zaposlenik već ima smjenu u ovom vremenskom periodu." });
  }
  if (error.code === "P2002") {
    return res.status(409).json({ success: false, message: "Zaposlenik s ovom e-mail adresom već postoji." });
  }
  if (error.code === "P2025") {
    return res.status(404).json({ success: false, message: "Traženi zapis nije pronađen." });
  }
  console.error(error);
  return res.status(500).json({ success: false, message: "Došlo je do greške na serveru." });
};

const zaposleniciController = {
  async getAll(req, res) {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);
    const activeQuery = req.query.aktivni;
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ success: false, message: "Neispravni parametri paginacije." });
    }
    if (activeQuery !== undefined && !["true", "false", "all"].includes(activeQuery)) {
      return res.status(400).json({ success: false, message: "Neispravan status zaposlenika." });
    }
    try {
      return res.json({
        success: true,
        ...(await service.getAll({
          page,
          limit,
          search: String(req.query.search ?? "").trim(),
          aktivni: activeQuery === "all" ? undefined : activeQuery !== "false",
        })),
      });
    } catch (error) {
      return fail(res, error);
    }
  },

  async create(req, res) {
    const validation = validateEmployeeData(req.body);
    if (validation) return res.status(400).json({ success: false, message: validation });
    try {
      const data = await service.create(req.body);
      return res.status(201).json({ success: true, data });
    } catch (error) {
      return fail(res, error);
    }
  },

  async getActiveOptions(req, res) {
    try {
      return res.json({ success: true, data: await service.getActiveOptions() });
    } catch (error) {
      return fail(res, error);
    }
  },

  async update(req, res) {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: "Neispravan ID zaposlenika." });
    const validation = validateEmployeeData(req.body, true);
    if (validation) return res.status(400).json({ success: false, message: validation });
    try {
      const data = await service.update(Number(req.params.id), req.body);
      return res.json({ success: true, data });
    } catch (error) {
      return fail(res, error);
    }
  },

  async deactivate(req, res) {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: "Neispravan ID zaposlenika." });
    try {
      const data = await service.deactivate(Number(req.params.id));
      return res.json({ success: true, data });
    } catch (error) {
      return fail(res, error);
    }
  },

  async reactivate(req, res) {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: "Neispravan ID zaposlenika." });
    try {
      const data = await service.reactivate(Number(req.params.id));
      return res.json({ success: true, data });
    } catch (error) {
      return fail(res, error);
    }
  },

  async getShifts(req, res) {
    const { od, do: doDatuma, zaposlenikId } = req.query;
    if (zaposlenikId !== undefined && !validId(zaposlenikId)) {
      return res.status(400).json({ success: false, message: "Neispravan ID zaposlenika." });
    }
    if ((od !== undefined && !validDate(od)) ||
        (doDatuma !== undefined && !validDate(doDatuma))) {
      return res.status(400).json({ success: false, message: "Datumi moraju biti u formatu YYYY-MM-DD." });
    }
    if (od && doDatuma && od > doDatuma) {
      return res.status(400).json({ success: false, message: "Početni datum ne može biti nakon završnog." });
    }
    try {
      const data = await service.getShifts({
        od,
        do: doDatuma,
        zaposlenikId: zaposlenikId ? Number(zaposlenikId) : undefined,
      });
      return res.json({ success: true, data });
    } catch (error) {
      return fail(res, error);
    }
  },

  async saveShift(req, res) {
    if (req.params.id && !validId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Neispravan ID smjene." });
    }
    const validation = validateShiftData(req.body);
    if (validation) return res.status(400).json({ success: false, message: validation });
    try {
      const data = await service.saveShift(
        { ...req.body, ZaposlenikID: Number(req.body.ZaposlenikID) },
        req.params.id ? Number(req.params.id) : undefined,
      );
      return res.status(req.params.id ? 200 : 201).json({ success: true, data });
    } catch (error) {
      return fail(res, error);
    }
  },

  async deleteShift(req, res) {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: "Neispravan ID smjene." });
    try {
      await service.deleteShift(Number(req.params.id));
      return res.json({ success: true });
    } catch (error) {
      return fail(res, error);
    }
  },
};

export default zaposleniciController;
