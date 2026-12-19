import { Router } from "express";
import finansijeController from "../controllers/finansijeController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";

export const createFinansijeRouter = ({
  controller = finansijeController,
  authMiddleware = authenticate,
} = {}) => {
  const router = Router();

  router.get(
    "/summary",
    authMiddleware,
    requirePermission("finansije.view"),
    controller.getSummary,
  );

  router.get(
    "/lookups",
    authMiddleware,
    requirePermission("finansije.view"),
    controller.getLookups,
  );

  router.get(
    "/racuni",
    authMiddleware,
    requirePermission("finansije.view"),
    controller.getAllRacuni,
  );

  router.get(
    "/racuni/:id",
    authMiddleware,
    requirePermission("finansije.view"),
    controller.getRacunById,
  );

  router.post(
    "/racuni",
    authMiddleware,
    requirePermission("finansije.create"),
    controller.createRacun,
  );

  router.post(
    "/racuni/iz-pregleda/:pregledId",
    authMiddleware,
    requirePermission("finansije.create"),
    controller.createRacunFromPregled,
  );

  router.post(
    "/racuni/:id/placanja",
    authMiddleware,
    requirePermission("finansije.update"),
    controller.addPlacanje,
  );

  router.patch(
    "/racuni/:id/ponisti",
    authMiddleware,
    requirePermission("finansije.cancel"),
    controller.cancelRacun,
  );

  return router;
};

export default createFinansijeRouter();
