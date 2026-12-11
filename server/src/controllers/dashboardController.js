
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
