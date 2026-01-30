import { InvoiceEvent } from "../../../models/invoice_event.model";

// Tipos extraídos del modelo
type InvoiceEventType = "CREATE" | "ISSUE" | "WEBHOOK" | "CANCEL" | "PAYMENT" | "ERROR" | "RETRY";
type InvoiceProvider = "FACTURAPI" | "FISCALAPI"; // null también es válido en modelo

interface CreateInvoiceEventParams {
  IdInvoice: number;
  Type: InvoiceEventType;
  Provider: InvoiceProvider;
  Message?: string;
  Payload?: any;
}

/**
 * Crea un registro en la tabla invoice_event
 */
export async function createInvoiceEvent({
  IdInvoice,
  Type,
  Provider,
  Message,
  Payload,
}: CreateInvoiceEventParams) {
  await InvoiceEvent.create({
    IdInvoice,
    Type,
    Provider,
    Message: Message ?? null,
    Payload: Payload ? JSON.stringify(Payload) : null,
    createdAt: new Date(),
  });
}
