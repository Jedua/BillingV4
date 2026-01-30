import dotenv from 'dotenv';
dotenv.config();
import * as fs from 'fs';
import { FiscalApiAdapter } from '../services/billing/providers/FiscalApiAdapter'

// TU ID REAL (El que obtuviste en el log verde anterior)
const INVOICE_ID = "4725d0cd-0d6b-4a37-a451-de44c78e1fa7";

(async () => {
    try {
        const adapter = new FiscalApiAdapter();
        const xmlBuffer = await adapter.download(INVOICE_ID, "xml");
        fs.writeFileSync("factura_prueba.xml", xmlBuffer);
        const pdfBuffer = await adapter.download(INVOICE_ID, "pdf");
        fs.writeFileSync("factura_prueba.pdf", pdfBuffer);
    } catch (error) {
        console.error("Error:", error);
    }
})();