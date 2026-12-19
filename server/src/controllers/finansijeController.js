import finansijeService from "../services/finansijeService.js";

const isValidId = (id) =>
  Number.isSafeInteger(Number(id)) && Number(id) > 0;

const ERROR_MAP = {
  RACUN_NOT_FOUND: [404, "Račun nije pronađen."],
  PACIJENT_NOT_FOUND: [404, "Pacijent nije pronađen."],
  TERMIN_NOT_FOUND: [404, "Termin nije pronađen."],
  USLUGA_NOT_FOUND: [404, "Odabrana usluga nije pronađena."],
  INVALID_DATA: [400, "Podaci nisu ispravni."],
  INVALID_PACIJENT: [400, "Pacijent je obavezan."],
  INVALID_TERMIN: [400, "ID termina nije ispravan."],
  INVALID_PREGLED: [400, "ID pregleda nije ispravan."],
  PREGLED_NOT_FOUND: [404, "Pregled nije pronađen."],
  PREGLED_CANCELLED: [
    409,
    "Nije moguće kreirati račun za stornirani pregled.",
  ],
  TRETMAN_ALREADY_BILLED: [
    409,
    "Jedan ili više tretmana su već fakturisani na aktivnom računu.",
  ],
  NO_UNBILLED_ITEMS: [
    409,
    "Nema nefakturisanih tretmana ili usluga za ovaj pregled.",
  ],
  INVALID_LINE_ITEM_TRETMAN: [400, "ID tretmana na stavci nije ispravan."],
  INVALID_DISCOUNT_TYPE: [
    400,
    "Tip popusta mora biti PROCENAT ili IZNOS.",
  ],
  INVALID_DISCOUNT_VALUE: [
    400,
    "Vrijednost popusta mora biti nenegativan broj.",
  ],
  INVALID_DISCOUNT_PERCENT: [
    400,
    "Procentualni popust ne može biti veći od 100%.",
  ],
  DISCOUNT_EXCEEDS_TOTAL: [
    400,
    "Iznos popusta ne može biti veći od ukupnog iznosa.",
  ],
  INVALID_DATE: [400, "Datum nije ispravan."],
  INVALID_DATE_RANGE: [
    400,
    "Početni datum ne može biti poslije završnog datuma.",
  ],
  INVALID_ROK_PLACANJA: [
    400,
    "Rok plaćanja ne može biti prije datuma izdavanja.",
  ],
  EMPTY_LINE_ITEMS: [400, "Račun mora sadržavati barem jednu stavku."],
  INVALID_LINE_ITEM: [400, "Stavka računa nije ispravna."],
  INVALID_LINE_ITEM_OPIS: [
    400,
    "Opis stavke je obavezan i može imati najviše 180 znakova.",
  ],
  INVALID_LINE_ITEM_KOLICINA: [
    400,
    "Količina stavke mora biti pozitivan broj.",
  ],
  INVALID_LINE_ITEM_CIJENA: [
    400,
    "Jedinična cijena stavke mora biti nenegativan broj.",
  ],
  INVALID_LINE_ITEM_USLUGA: [400, "ID usluge na stavci nije ispravan."],
  AMOUNT_TOO_LARGE: [400, "Ukupan iznos računa premašuje dozvoljeni maksimum."],
  INVALID_PAYMENT_AMOUNT: [
    400,
    "Iznos plaćanja mora biti pozitivan broj.",
  ],
  INVALID_PAYMENT_METHOD: [
    400,
    "Način plaćanja mora biti Gotovina, Kartica ili Bankovni transfer.",
  ],
  OVERPAYMENT: [
    400,
    "Iznos plaćanja premašuje preostali dug po računu.",
  ],
  RACUN_CANCELLED: [409, "Nije moguće evidentirati plaćanje za poništen račun."],
  RACUN_ALREADY_PAID: [409, "Račun je već u potpunosti plaćen."],
  RACUN_ALREADY_CANCELLED: [409, "Račun je već poništen."],
  CANNOT_CANCEL_WITH_PAYMENTS: [
    409,
    "Nije moguće poništiti račun koji već ima evidentirana plaćanja.",
  ],
  DUPLICATE_BROJ_RACUNA: [409, "Račun s tim brojem već postoji."],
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

export const createFinansijeController = (service = finansijeService) => ({
  getSummary: async (req, res) => {
    try {
      const { from, to } = req.query;
      const data = await service.getSummary({ from, to });

      res.json({
        success: true,
        data,
      });
    } catch (error) {
      handleError(res, error);
    }
  },

  getLookups: async (req, res) => {
    try {
      const data = await service.getLookupData();

      res.json({
        success: true,
        data,
      });
    } catch (error) {
      handleError(res, error);
    }
  },

  getAllRacuni: async (req, res) => {
    try {
      const {
        page = 1,
        limit = 10,
        search = "",
        status,
        pacijentId,
        from,
        to,
        sortBy = "datum",
        sortOrder = "desc",
      } = req.query;

      if (pacijentId !== undefined && pacijentId !== "" && !isValidId(pacijentId)) {
        return res.status(400).json({
          success: false,
          message: "ID pacijenta nije ispravan.",
        });
      }

      const result = await service.getAllRacuni({
        page,
        limit,
        search,
        status,
        pacijentId,
        from,
        to,
        sortBy,
        sortOrder,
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

  getRacunById: async (req, res) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: "ID računa nije ispravan.",
        });
      }

      const data = await service.getRacunById(id);

      res.json({
        success: true,
        data,
      });
    } catch (error) {
      handleError(res, error);
    }
  },

  createRacun: async (req, res) => {
    try {
      const hasDiscount =
        Number(req.body?.PopustVrijednost || 0) > 0 ||
        (Array.isArray(req.body?.Stavke) &&
          req.body.Stavke.some((s) => Number(s?.PopustVrijednost || 0) > 0));

      if (hasDiscount && !req.user?.dopustenja?.includes("finansije.discount")) {
        return res.status(403).json({
          success: false,
          message: "Nemate dopuštenje za odobravanje popusta.",
        });
      }

      const data = await service.createRacun(req.body);

      res.status(201).json({
        success: true,
        message: "Račun je uspješno kreiran.",
        data,
      });
    } catch (error) {
      handleError(res, error);
    }
  },

  createRacunFromPregled: async (req, res) => {
    try {
      const { pregledId } = req.params;
      if (!isValidId(pregledId)) {
        return res.status(400).json({
          success: false,
          message: "ID pregleda nije ispravan.",
        });
      }

      const hasDiscount =
        Number(req.body?.PopustVrijednost || 0) > 0 ||
        (Array.isArray(req.body?.StavkePopusti) &&
          req.body.StavkePopusti.some(
            (s) => Number(s?.PopustVrijednost || 0) > 0,
          ));

      if (hasDiscount && !req.user?.dopustenja?.includes("finansije.discount")) {
        return res.status(403).json({
          success: false,
          message: "Nemate dopuštenje za odobravanje popusta.",
        });
      }

      const data = await service.createRacunFromPregled(pregledId, req.body);

      res.status(201).json({
        success: true,
        message: "Račun iz pregleda je uspješno kreiran.",
        data,
      });
    } catch (error) {
      handleError(res, error);
    }
  },

  addPlacanje: async (req, res) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: "ID računa nije ispravan.",
        });
      }

      const data = await service.addPlacanje(id, req.body);

      res.status(201).json({
        success: true,
        message: "Plaćanje je uspješno evidentirano.",
        data,
      });
    } catch (error) {
      handleError(res, error);
    }
  },

  cancelRacun: async (req, res) => {
    try {
      const { id } = req.params;
      if (!isValidId(id)) {
        return res.status(400).json({
          success: false,
          message: "ID računa nije ispravan.",
        });
      }

      const data = await service.cancelRacun(
        id,
        req.body?.Napomena,
      );

      res.json({
        success: true,
        message: "Račun je uspješno poništen.",
        data,
      });
    } catch (error) {
      handleError(res, error);
    }
  },
});

const finansijeController = createFinansijeController();

export default finansijeController;
