import { Router } from "express";
import { authJwt } from "../middlewares/authJwt";
import { requireScopes } from "../middlewares/requireScopes";
import { createOrSyncCustomer, getAllCustomers } from "../controllers/customers.controller";
import { validateRfc } from "../middlewares/validateRfc";

const router = Router();

router.post(
  "/",
  authJwt,
  requireScopes(["billing:write"]),
  /*validateRfc,*/
  createOrSyncCustomer
);

router.get(
  "/",
  authJwt,
  requireScopes(["billing:read"]),
  getAllCustomers
);

export default router;
