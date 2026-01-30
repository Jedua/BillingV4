// src/services/billing/helpers/saveInvoiceFiles.ts

import fs from "fs";
import path from "path";
import axios from "axios";

// Opcional: tipado mínimo para params
interface SaveInvoiceFilesParams {
  provider: "FACTURAPI" | "FISCALAPI";
  invoiceResponse: any;
  fileBaseName: string;
  dir?: string;
}

export function getFiscalApiHeaders() {
  const apiKey = process.env.FISCAL_API_KEY;
  const tenantKey = process.env.FISCAL_TENANT_KEY;
  if (!apiKey) throw new Error("❌ FISCAL_API_KEY no definida en .env");
  if (!tenantKey) throw new Error("❌ FISCAL_TENANT_KEY no definida en .env");

  return {
    "X-API-KEY": apiKey,
    "X-TENANT-KEY": tenantKey,
    "Content-Type": "application/json",
  };
}

/**
 * Guarda el PDF/XML de Facturapi o el XML de FiscalAPI como respaldo local.
 */
export async function saveInvoiceFiles({
  provider,
  invoiceResponse,
  fileBaseName,
  dir = './invoices',
}: SaveInvoiceFilesParams) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  // PDF Facturapi (respaldo local)
  if (provider === 'FACTURAPI' && invoiceResponse.pdf) {
    const pdfBuffer = Buffer.from(invoiceResponse.pdf, 'base64');
    fs.writeFileSync(path.join(dir, `${fileBaseName}_facturapi.pdf`), pdfBuffer);
  }

  // XML Facturapi (respaldo local)
  if (provider === 'FACTURAPI' && invoiceResponse.xml) {
    const xmlBuffer = Buffer.from(invoiceResponse.xml, 'base64');
    fs.writeFileSync(path.join(dir, `${fileBaseName}_facturapi.xml`), xmlBuffer);
  }

  // XML FiscalAPI (si lo tienes, respaldo local)
  if (provider === 'FISCALAPI' && invoiceResponse.xml) {
    const xmlBuffer = Buffer.from(invoiceResponse.xml, 'base64');
    fs.writeFileSync(path.join(dir, `${fileBaseName}_fiscalapi.xml`), xmlBuffer);
  }
}

/**
 * Envía la factura por correo usando FiscalAPI.
 * FiscalAPI genera y manda el PDF al cliente, con tu branding/logo/colores.
 */
export async function fiscalApiSendInvoice({
  invoiceId,
  toEmail,
  base64Logo,
  bandColor = "#FFA500",
  fontColor = "#FFFFFF",
}: {
  invoiceId: string;
  toEmail: string;
  base64Logo?: string;
  bandColor?: string;
  fontColor?: string;
}): Promise<boolean> {
  const url = "https://test.fiscalapi.com/api/v4/invoices/send";
  const headers = getFiscalApiHeaders();

  const payload = {
    invoiceId,
    ...(toEmail ? { toEmail } : {}),
    ...(base64Logo ? { base64Logo } : {}),
    bandColor,
    fontColor,
  };

  try {
    const { data } = await axios.post(url, payload, { headers });
    if (data.ok || data.succeeded) {
      console.log("FiscalAPI: Factura enviada por correo correctamente");
      return true;
    } else {
      console.error("FiscalAPI: No pudo enviar el correo:", data);
      return false;
    }
  } catch (err: any) {
    console.error("FiscalAPI: Error enviando correo:", err.response?.data || err.message);
    return false;
  }
}
