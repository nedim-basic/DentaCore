
import express from "express";
import { getAnalytics, getDashboard } from "../controllers/dashboardController.js";
import { authenticate } from "../middleware/authMiddleWare.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";

const router = express.Router();

router.get("/", authenticate, requirePermission("dashboard.view"), getDashboard);
router.get("/reports", authenticate, requirePermission("dashboard.view"), getAnalytics);

export default router;
