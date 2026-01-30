import Facturapi from "facturapi";
import { BillingProvider, BillingPayload, IssueResult } from "./BillingProvider";

export class FacturapiAdapter implements BillingProvider {
  private client: any;

  constructor(apiKey: string) {
    this.client = new Facturapi(apiKey);
  }

  async ensureCustomer(customerData: any): Promise<string> {
    try {
      const searchResult = await this.client.customers.list({
        q: customerData.rfc,
        limit: 1
      });

      if (searchResult.data && searchResult.data.length > 0) {
        return searchResult.data[0].id;
      }

      const newCustomer = await this.client.customers.create({
        legal_name: customerData.name,
        tax_id: customerData.rfc,
        tax_system: customerData.taxRegime,
        email: customerData.email,
        address: {
          zip: customerData.address.zip,
          street: customerData.address.street,
          exterior: customerData.address.exterior,
          interior: customerData.address.interior,
          neighborhood: customerData.address.neighborhood,
          city: customerData.address.city,
          municipality: customerData.address.municipality,
          state: customerData.address.state,
          country: "MEX"
        }
      });

      return newCustomer.id;
    } catch (error: any) {
      console.error("[FACTURAPI] Error en ensureCustomer:", error.message);
      throw new Error(`Facturapi Customer Error: ${error.message}`);
    }
  }

  async issue(payload: BillingPayload, idempotencyKey: string): Promise<IssueResult> {
    try {
      const invoiceData = {
        customer: payload.customer.id,
        items: payload.items.map(item => ({
          quantity: item.quantity,
          product: {
            description: item.description,
            product_key: item.productKey,
            price: item.unitPrice,
            unit_key: item.unitCode,
            unit_name: "Unidad de servicio",
            taxes: item.taxes?.map(tax => ({
                type: tax.type,   // "IVA"
                rate: tax.rate,   // 0.16
            })) || [{ type: "IVA", rate: 0.16 }]
          }
        })),
        payment_form: payload.paymentForm, // "03"
        payment_method: payload.paymentMethod, // "PUE"
        use: payload.customer.cfdiUse, // "G03"
        series: payload.series,
        folio_number: payload.folio ? parseInt(payload.folio) : undefined,
        currency: payload.currency || "MXN"
      };

      // Emitir factura
      const invoice = await this.client.invoices.create(invoiceData);

      if (payload.customer.email) {
        try {
            console.log(`Enviando correo a: ${payload.customer.email}`);
            await this.sendEmail(invoice.id, payload.customer.email);
            console.log("Correo enviado exitosamente.");
        } catch (emailError: any) {
            console.warn("La factura se creó, pero falló el envío de correo:", emailError.message);
        }
      }
      
      return {
        uuid: invoice.uuid,
        providerInvoiceId: invoice.id,
        status: invoice.status,
        rawResponse: invoice
      };

    } catch (error: any) {
      console.error("[FACTURAPI] Error en issue:", error.message);
      throw new Error(`Facturapi Issue Error: ${error.message}`);
    }
  }

  async cancel(id: string, motive: string, substitutionUuid?: string): Promise<any> {
    try {
      // Facturapi pide (invoiceId, { motive: "01", substitution: "..." })
      // O simplemente (invoiceId) y usa "02" por defecto.
      
      // Mapeo de motivos del SAT
      // "01" = "Comprobante emitido con errores con relación"
      // "02" = "Comprobante emitido con errores sin relación"
      
      if (motive === "01" && substitutionUuid) {
          return await this.client.invoices.cancel(id, { motive, substitution: substitutionUuid });
      } else {
          return await this.client.invoices.cancel(id, { motive });
      }

    } catch (error: any) {
      throw new Error(`Facturapi Cancel Error: ${error.message}`);
    }
  }

  async download(providerInvoiceId: string, format: "pdf" | "xml"): Promise<any> {
    try {
      if (format === "pdf") {
        return await this.client.invoices.downloadPdf(providerInvoiceId);
      } else {
        return await this.client.invoices.downloadXml(providerInvoiceId);
      }
    } catch (error: any) {
      throw new Error(`Facturapi Download Error: ${error.message}`);
    }
  }

  async sendEmail(providerInvoiceId: string, email?: string): Promise<any> {
    try {
      // Si recibimos un email, lo enviamos en el objeto de opciones.
      // Si es undefined, Facturapi usará el correo guardado en el cliente.
      const options = email ? { email } : undefined;
      
      return await this.client.invoices.sendByEmail(providerInvoiceId, options);
    } catch (error: any) {
      throw new Error(`Facturapi Email Error: ${error.message}`);
    }
  }
  
}