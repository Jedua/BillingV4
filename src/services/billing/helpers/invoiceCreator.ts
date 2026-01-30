// src/services/billing/helpers/invoiceCreator.ts
import { Invoice } from "../../../models/invoice.model";
import { InvoiceItem } from "../../../models/invoice_item.model";

interface CreateInvoiceParams {
    provider: "FACTURAPI" | "FISCALAPI";
    providerInvoiceId: string;
    uuid: string;
    status: string;
    idCustomer: number;
    total: number;
    subtotal: number;
    currency: string;
    payload: any; // respaldo
    IdTenant: number;
    originPlatform?: string;
    originRefId: string | null;
    UsageCFDI: string;
    PaymentForm: string;
    PaymentMethod: string;
    Series: string;
    Folio: string;
    IdempotencyKey: string;
    RawRequest: any;
}

export async function createInvoiceLocal(params: CreateInvoiceParams) {
    const invoice = await Invoice.create({
        Provider: params.provider,
        ProviderInvoiceId: params.providerInvoiceId,
        UUID: params.uuid,
        Status: params.status,
        IdCustomer: params.idCustomer,
        Total: params.total,
        Subtotal: params.subtotal,
        Currency: params.currency,
        Payload: JSON.stringify(params.payload),
        IdTenant: params.IdTenant,
        originRefId: params.originRefId,
        UsageCFDI: params.UsageCFDI,
        PaymentForm: params.PaymentForm,
        PaymentMethod: params.PaymentMethod,
        Series: params.Series,
        Folio: params.Folio,
        IdempotencyKey: params.IdempotencyKey,
        RawRequest: JSON.stringify(params.RawRequest),
        originPlatform: params.originPlatform || "OTHER",
        createdAt: new Date(),
    });
    return invoice;
}

