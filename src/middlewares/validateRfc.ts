import { Request, Response, NextFunction } from "express";
import axios from "axios";
import { FacturapiAdapter } from "../services/billing/providers/FacturapiAdapter";

export async function validateRfc(req: Request, res: Response, next: NextFunction) {
  const rfc = req.body.rfc;

  if (!rfc) {
    return res.status(400).json({ error: "RFC es requerido" });
  }

  try {
    const baseurl = process.env.BASE_FACTURAPI
    const facturapiKey = process.env.FACTURAPI_KEY_TEST;
    const resp = await axios.get(`${baseurl}/customers/rfc/${rfc}`, {
      headers: { Authorization: `Bearer ${facturapiKey}` },
      timeout: 3000
    });

    if (!resp.data.valid) {
      return res.status(400).json({ error: "RFC no válido según Facturapi" });
    }
    return next();

  } catch (err: any) {
    console.error(`[validateRfc] Error al validar RFC con Facturapi: ${err.message}`);
    // continuar aunque la API falle
    return next();
  }
}