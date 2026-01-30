import { Router } from "express";
import * as authController from "../controllers/auth.controller";
import { rateLimitAuth } from "../middlewares/rateLimitAuth";
import { authJwt } from "../middlewares/authJwt";
import { downloadInvoiceFile } from "../controllers/billing.controller";

const router = Router();

router.post("/token", rateLimitAuth, authController.token);
router.post("/refresh", authController.refresh);
router.post("/revoke", authJwt, authController.revoke);
export default router;
