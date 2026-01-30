// src/middlewares/cfdi-validator.ts
import { NextFunction, Request, Response } from "express";

// Listas oficiales del SAT (simplificadas)
const usosCfdiValidos: string[] = [
  "G01", "G02", "G03", "I01", "I02", "I03", "I04", "I05", "I06", "I07", "I08",
  "D01", "D02", "D03", "D04", "D05", "D06", "D07", "D08", "D09", "D10",
  "S01", "CP01", "CN01", "P01"
];

const regimensPersonaMoral = new Set([
  "601", "603", "607", "610", "620", "622", "623", "624", "628"
]);

const regimensPersonaFisica = new Set([
  "605", "606", "608", "611", "612", "614", "615", "616", "621", "625", "626"
]);

function isValidCfdiUseForRegime(cfdiUse: string, taxRegime: string): boolean {
  if (!usosCfdiValidos.includes(cfdiUse)) return false;
  if (regimensPersonaMoral.has(taxRegime)) return true;
  if (regimensPersonaFisica.has(taxRegime)) return true;
  return false;
}

export function cfdiValidatorMiddleware(req: Request, res: Response, next: NextFunction) {
  const cfdiUse = req.body?.customer?.cfdiUse;
  const taxRegime = req.body?.customer?.taxRegime;

  if (!cfdiUse || !taxRegime) {
    return res.status(400).json({
      error: "Faltan campos requeridos: customer.cfdiUse o customer.taxRegime"
    });
  }

  if (!isValidCfdiUseForRegime(cfdiUse, taxRegime)) {
    return res.status(400).json({
      error: `El uso CFDI \"${cfdiUse}\" no es válido para el régimen fiscal \"${taxRegime}\"`
    });
  }

  next();
}
