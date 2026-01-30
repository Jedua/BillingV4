import { Router } from "express";
import { authJwt, requireScopes } from "../middlewares/authJwt";
import * as BillingController from "../controllers/billing.controller";
import { cfdiValidatorMiddleware } from "../middlewares/cfdi-validator";
import { downloadInvoiceFile, sendEmail } from "../controllers/billing.controller";

const router = Router();

// ==========================================
// RUTAS DE FACTURACIÓN (V4 - FALLBACK SYSTEM)
// ==========================================

/**
 * CREAR FACTURA
 * POST /api/billing/invoices
 * Usa el BillingService V4 para intentar Facturapi -> FiscalApi -> Error
 */
router.post(
  "/invoices",
  authJwt,
  requireScopes(["billing:write"]),
  cfdiValidatorMiddleware, // Valida que el payload cumpla reglas del SAT antes de llamar a las APIs
  BillingController.createInvoice
);

/**
 * CANCELAR FACTURA (UNIFICADO)
 * DELETE /api/billing/invoices/:id
 * Recibe el UUID local de la factura.
 * El backend busca en la BD qué proveedor se usó y ejecuta la cancelación correspondiente.
 */
router.delete(
  "/invoices/:id", // <-- Ruta estandarizada
  authJwt,
  requireScopes(["billing:delete"]),
  BillingController.cancelInvoice
);


router.get("/invoices/:uuid/download", downloadInvoiceFile);
// POST /api/v1/billing/invoices/:uuid/email
router.post("/invoices/:uuid/email", sendEmail);

// ==========================================
// RUTAS AUXILIARES / LEGACY
// ==========================================

/* NOTA: Las siguientes rutas requieren que migres la lógica de Productos
   y Archivos Fiscales al nuevo BillingService V4.
   Las dejo comentadas para evitar errores de compilación si borraste 
   los métodos antiguos del servicio.
*/

// router.post("/products", authJwt, BillingController.createFiscalProduct);
// router.get("/products", authJwt, BillingController.listFiscalProducts);
// router.get("/tax-files", authJwt, BillingController.getTaxFiles);

export default router;