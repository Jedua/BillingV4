import dotenv from 'dotenv';
dotenv.config();
import { FiscalApiAdapter } from '../services/billing/providers/FiscalApiAdapter';

// ID REAL DE LA FACTURA EXISTENTE
const INVOICE_ID = "4725d0cd-0d6b-4a37-a451-de44c78e1fa7"; 
const DESTINATARIO = "eduardo.campuzano@virwo.com";

(async () => {
    const adapter = new FiscalApiAdapter();
    console.log(`Probando envío a ${DESTINATARIO}...`);
    await adapter.sendEmail(INVOICE_ID, DESTINATARIO);
})();