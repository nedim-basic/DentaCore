
import authService from "../services/authService.js";

export const login = async (req, res) => {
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


