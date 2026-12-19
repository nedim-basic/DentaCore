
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
};

export default inventureController;
