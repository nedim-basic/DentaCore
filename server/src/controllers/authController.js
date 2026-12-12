
import authService from "../services/authService.js";

const login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (
      typeof identifier !== "string" ||
      typeof password !== "string" ||
      !identifier.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Unesite korisničko ime/e-mail i lozinku.",
      });
    }

    const result = await authService.login(
      identifier.trim(),
      password
    );

    return res.status(200).json({
      success: true,
      message: "Uspješna prijava.",
      data: result,
    });
  } catch (error) {
    console.error("Login greška:", error);

    return res.status(401).json({
      success: false,
      message: "Neispravni pristupni podaci.",
    });
  }
};

const me = async (req, res) => {
  try {
    const korisnik = await authService.getCurrentUser(
      req.user.korisnikId
    );

    if (!korisnik) {
      return res.status(401).json({
        success: false,
        message: "Korisnički nalog nije aktivan.",
      });
    }

    return res.status(200).json({
      success: true,
      data: korisnik,
    });
  } catch (error) {
    console.error("Provjera sesije greška:", error);

    return res.status(500).json({
      success: false,
      message: "Greška prilikom provjere sesije.",
    });
  }
};

export { login, me };
