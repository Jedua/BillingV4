import { v4 as uuidv4 } from "uuid";
import { FacturapiAdapter } from "./providers/FacturapiAdapter";
import { FiscalApiAdapter } from "./providers/FiscalApiAdapter";
import { BillingProvider, BillingPayload, IssueResult } from "./providers/BillingProvider";
import { Invoice } from "../../models/invoice.model";
import { Customer } from "../../models/customer.model";
import { InvoiceItem } from "../../models/invoice_item.model";
import { InvoiceEvent } from "../../models/invoice_event.model";

export class BillingService {
  private facturapi: FacturapiAdapter;
  private fiscalapi: FiscalApiAdapter;
  constructor() {
    this.facturapi = new FacturapiAdapter(process.env.FACTURAPI_KEY!);
    this.fiscalapi = new FiscalApiAdapter();
  }

  async createInvoice(tenantId: string, payload: BillingPayload): Promise<Invoice> {
    let localCustomer = await Customer.findOne({
      where: {
        tenantId: tenantId,
        taxId: payload.customer.rfc
      }
    });

    if (!localCustomer) {
      localCustomer = await Customer.create({
        tenantId: tenantId,
        legalName: payload.customer.name || "Cliente General",
        taxId: payload.customer.rfc || "XAXX010101000",
        taxSystem: payload.customer.taxRegime || "601",
        zipCode: payload.customer.address?.zip || "00000",
        email: payload.customer.email || "sin-email@virwo.com",
        address: payload.customer.address || {}
      });
    }
    let issueResult: IssueResult;
    let providerUsed: "FACTURAPI" | "FISCALAPI";

    try {
      console.log("Intentando timbrar con FACTURAPI...");
      issueResult = await this.emitWithProvider(this.facturapi, payload, localCustomer);
      providerUsed = "FACTURAPI";

    } catch (error: any) {
      console.error(`Facturapi falló: ${error.message}. Iniciando protocolo de respaldo...`);
      try {
        console.log("Intentando timbrar con FISCALAPI (Respaldo)...");
        if (!this.fiscalapi) throw new Error("Adaptador FiscalAPI no inicializado");

        issueResult = await this.emitWithProvider(this.fiscalapi, payload, localCustomer);
        providerUsed = "FISCALAPI";

      } catch (fiscalError: any) {
        console.error("Falla total en ambos proveedores.");
        throw new Error(`Falla crítica de facturación. Facturapi: ${error.message} | FiscalAPI: ${fiscalError.message}`);
      }
    }
    try {
      const subtotalCalculated = payload.items.reduce((acc, item) => acc + (item.unitPrice * item.quantity), 0);
      const totalCalculated = payload.items.reduce((acc, item) => {
        const lineTotal = item.unitPrice * item.quantity;
        const taxAmount = item.taxes ? item.taxes.reduce((tAcc, tax) => tAcc + (lineTotal * (tax.rate || 0.16)), 0) : (lineTotal * 0.16);
        return acc + lineTotal + taxAmount;
      }, 0);

      const newInvoice = await Invoice.create({
        id: undefined,
        tenantId: tenantId,
        organizationId: tenantId,
        customerId: localCustomer.id,
        type: "I",
        status: issueResult.status === 'valid' ? 'valid' : 'error',
        uuid: issueResult.uuid,
        series: payload.series,
        folio: payload.folio,
        date: new Date(),
        subtotal: subtotalCalculated,
        total: totalCalculated,
        currency: (payload.currency || "MXN") as "MXN" | "USD",
        exchangeRate: payload.exchangeRate || 1,
        providerUsed: providerUsed!,
        providerTransactionId: issueResult.providerInvoiceId,
        rawResponse: issueResult.rawResponse,
        paymentForm: payload.paymentForm,
        paymentMethod: payload.paymentMethod,
        use: payload.customer.cfdiUse
      } as any);
      if (payload.items && payload.items.length > 0) {
        const itemsToCreate = payload.items.map(item => ({
          invoiceId: newInvoice.id,
          quantity: item.quantity,
          description: item.description,
          productKey: item.productKey,
          unitKey: item.unitCode,
          unitPrice: item.unitPrice,
          discount: item.discount || 0,
          total: (item.quantity * item.unitPrice) - (item.discount || 0),
          taxes: item.taxes || null
        }));

        await InvoiceItem.bulkCreate(itemsToCreate);
      }

      await InvoiceEvent.create({
        invoiceId: newInvoice.id,
        type: "created",
        description: `Factura timbrada exitosamente vía ${providerUsed}`,
        metadata: {
          providerId: issueResult.providerInvoiceId,
          uuid: issueResult.uuid
        }
      });

      return newInvoice;

    } catch (dbError: any) {
      console.error("Error crítico guardando en BD V4:", dbError);
      throw new Error(`Error de consistencia CRÍTICO: Factura timbrada (${issueResult.uuid}) pero falló el guardado local. Contacte a soporte.`);
    }
  }

  /**
   * Cancelación Inteligente V4
   */
  async cancelInvoice(invoiceId: string, motive: string, substitutionUuid?: string) {
    const invoice = await Invoice.findByPk(invoiceId);

    if (!invoice) {
      const error: any = new Error("Factura no encontrada");
      error.statusCode = 404;
      throw error;
    }

    if (invoice.status === 'canceled') {
      return { message: "La factura ya estaba cancelada.", status: "canceled" };
    }

    const providerId = invoice.providerTransactionId;
    if (!providerId) {
      throw new Error("La factura no tiene ID de transacción del proveedor.");
    }

    let cancelResult: any;

    try {
      if (invoice.providerUsed === 'FACTURAPI') {
        console.log(`Cancelando factura ${invoice.folio} en FACTURAPI...`);
        if (substitutionUuid) {
          cancelResult = await this.facturapi.cancel(providerId, motive);
        } else {
          cancelResult = await this.facturapi.cancel(providerId, motive);
        }

      } else if (invoice.providerUsed === 'FISCALAPI') {
        throw new Error("Cancelación en FiscalApi no habilitada.");
      } else {
        throw new Error(`Proveedor desconocido: ${invoice.providerUsed}`);
      }
      invoice.status = 'canceled';
      await invoice.save();
      await InvoiceEvent.create({
        invoiceId: invoice.id,
        type: "canceled",
        description: `Cancelada en ${invoice.providerUsed}. Motivo: ${motive}`,
        metadata: cancelResult
      });

      return {
        success: true,
        newStatus: invoice.status,
        providerResponse: cancelResult
      };

    } catch (error: any) {
      console.error("Error al cancelar:", error.message);
      await InvoiceEvent.create({
        invoiceId: invoice.id,
        type: "error",
        description: `Fallo al cancelar: ${error.message}`,
        metadata: { error: error.details || error.message }
      });
      throw error;
    }
  }

  private async emitWithProvider(
    provider: BillingProvider,
    payload: BillingPayload,
    localCustomer: Customer
  ): Promise<IssueResult> {

    const remoteCustomerId = await provider.ensureCustomer({
      rfc: localCustomer.taxId,
      name: localCustomer.legalName,
      taxRegime: localCustomer.taxSystem,
      email: localCustomer.email,
      address: localCustomer.address as any
    });

    const finalPayload = { ...payload };
    finalPayload.customer.id = remoteCustomerId;

    return await provider.issue(finalPayload, uuidv4());
  }

  async downloadInvoice(uuidOrId: string, format: "pdf" | "xml", tenantId: string) {
    const invoice = await Invoice.findOne({
      where: {
        uuid: uuidOrId,
      }
    });

    if (!invoice) {
      throw new Error("La factura no existe o no pertenece a esta organización");
    }
    const provider = this.getProvider(invoice.providerUsed);
    return await provider.download(invoice.providerTransactionId, format);
  }

  private getProvider(providerName: string): BillingProvider {
    if (providerName === 'FACTURAPI') return this.facturapi;
    if (providerName === 'FISCALAPI') return this.fiscalapi;
    throw new Error(`Proveedor no soportado: ${providerName}`);
  }

  async sendInvoiceEmail(uuid: string, email?: string) {
    const invoice = await Invoice.findOne({
      where: { uuid: uuid }
    });

    if (!invoice) {
      throw new Error("La factura no existe");
    }
    const provider = this.getProvider(invoice.providerUsed);
    await provider.sendEmail(invoice.providerTransactionId, email);

    return { success: true, message: "Correo enviado correctamente" };
  }

}