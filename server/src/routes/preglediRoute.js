import { Router } from "express";
import preglediController from "../controllers/preglediController.js";
import { authenticate } from "../middleware/authMiddleWare.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";

export const createPreglediRouter = ({
  controller = preglediController,
  authMiddleware = authenticate,
} = {}) => {
  const router = Router();

  router.get(
    "/lookups",
    authMiddleware,
    requirePermission("pregledi.view"),
    controller.getLookups,
  );

  router.get(
    "/",
    authMiddleware,
    requirePermission("pregledi.view"),
    controller.getAll,
  );

  router.get(
    "/:id",
    authMiddleware,
    requirePermission("pregledi.view"),
    controller.getById,
  );

  router.post(
    "/",
    authMiddleware,
    requirePermission("pregledi.create"),
    controller.create,
  );

  router.post(
    "/:id/tretmani",
    authMiddleware,
    requirePermission("pregledi.update"),
    controller.addTretman,
  );

  router.patch(
    "/:id/zavrsi",
    authMiddleware,
    requirePermission("pregledi.update"),
    controller.finish,
  );

  router.patch(
    "/:id/storniraj",
    authMiddleware,
    requirePermission("pregledi.cancel"),
    controller.cancel,
  );

  return router;
};

export default createPreglediRouter();
