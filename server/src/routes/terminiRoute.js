
import { Router } from "express";
import terminiController from "../controllers/terminiController.js";

const router = Router();

router.get("/", terminiController.getAll);
router.get("/form-options", terminiController.getFormOptions);
router.get("/:id", terminiController.getById);
router.post("/", terminiController.create);
router.put("/:id", terminiController.update);
router.patch("/:id/status", terminiController.updateStatus);
router.delete("/:id", terminiController.cancel);

export default router;
