
import dashboardService from "../services/dashboardService.js";

export const getDashboard = async (req, res) => {
    try {
        const dashboard = await dashboardService.getDashboard();

        return res.status(200).json({
            success: true,
            data: dashboard,
        });

    } catch (error) {
        console.error("Greška pri učitavanju dashboarda:", error);

        return res.status(500).json({
            success: false,
            message: "Došlo je do greške pri učitavanju dashboarda.",
        });
    }
};

const isValidDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export const getAnalytics = async (req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const from = req.query.from || `${today.slice(0, 4)}-01-01`;
    const to = req.query.to || today;
    if (!isValidDate(from) || !isValidDate(to) || from > to) {
        return res.status(400).json({
            success: false,
            message: "Odaberite ispravan raspon datuma.",
        });
    }

    const start = new Date(`${from}T00:00:00.000Z`);
    const toDate = new Date(`${to}T00:00:00.000Z`);
    if (toDate.getTime() - start.getTime() >= 366 * 24 * 60 * 60 * 1000) {
        return res.status(400).json({
            success: false,
            message: "Izvještaj može obuhvatiti najviše 366 dana.",
        });
    }
    const endExclusive = new Date(toDate);
    endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);

    try {
        const data = await dashboardService.getAnalytics({
            from: start,
            to: toDate,
            start,
            endExclusive,
        });
        return res.status(200).json({ success: true, data });
    } catch (error) {
        console.error("Greška pri učitavanju analitike:", error);
        return res.status(500).json({
            success: false,
            message: "Došlo je do greške pri učitavanju izvještaja.",
        });
    }
};
