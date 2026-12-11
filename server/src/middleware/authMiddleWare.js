
import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";

export const authenticate = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Potrebna je prijava.",
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const korisnik = await prisma.korisnici.findUnique({
            where: {
                KorisnikID: decoded.korisnikId,
            },
            select: {
                KorisnikID: true,
                Aktivan: true,
                UlogaID: true,
            },
        });

        if (!korisnik || !korisnik.Aktivan) {
            return res.status(401).json({
                success: false,
                message: "Korisnički nalog nije aktivan.",
            });
        }

        req.user = {
            korisnikId: korisnik.KorisnikID,
            ulogaId: korisnik.UlogaID,
        };

        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Sesija je istekla ili nije validna.",
        });
    }
};