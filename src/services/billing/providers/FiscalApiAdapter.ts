import axios, { AxiosInstance } from "axios";
import * as fs from "fs";
import * as path from "path";
import { BillingProvider, BillingPayload, IssueResult } from "./BillingProvider";
import { MailerService } from "../../mail/MailerService";

export class FiscalApiAdapter implements BillingProvider {
  private client: AxiosInstance;
  private apiKey: string;
  private tenantKey: string;
  private issuerId: string;

  constructor() {
    this.apiKey = process.env.FISCAL_API || "";
    this.tenantKey = process.env.FISCAL_TENANT_KEY || "";
    this.issuerId = process.env.FISCAL_ISSUER_ID || "";

    const baseURL = (process.env.BASE_FISCALAPI || "https://test.fiscalapi.com/api/v4").replace(/\/$/, "");

    this.client = axios.create({
      baseURL,
      headers: {
        "X-API-KEY": this.apiKey,
        "X-TENANT-KEY": this.tenantKey,
        "Content-Type": "application/json",
      },
    });
  }

  // --- GESTIÓN DE CLIENTES ---
  async ensureCustomer(customerData: any): Promise<string> {
    const basePayload = {
      legalName: customerData.name || "Cliente General",
      email: customerData.email || "cliente@sin-email.com",
      password: "UserPass123!",
      rfc: customerData.rfc || customerData.taxId,
      taxRegime: customerData.taxRegime || "601",
      cfdiUse: customerData.cfdiUse || "G03",
      address: {
        zip: customerData.address?.zip || "00000",
        street: customerData.address?.street || "Conocido",
        exterior: customerData.address?.exterior || "SN",
        neighborhood: customerData.address?.neighborhood || "",
        city: customerData.address?.city || "",
        municipality: customerData.address?.municipality || "",
        state: customerData.address?.state || "",
        country: "MEX"
      }
    };

    try {
      const response = await this.client.post("/people", basePayload);
      return response.data?.data?.id;
    } catch (e: any) {
      const errorList = e?.response?.data?.data || [];
      const isDuplicate = errorList.some((err: any) => err.errorCode === "DuplicateUserName");
      if (isDuplicate || e.response?.status === 400) {
        const emailParts = basePayload.email.split('@');
        const uniqueSuffix = `+${basePayload.rfc}.${Date.now()}`;
        const aliasEmail = emailParts.length === 2
          ? `${emailParts[0]}${uniqueSuffix}@${emailParts[1]}`
          : `${basePayload.email}${uniqueSuffix}@example.com`;
        const retryRes = await this.client.post("/people", { ...basePayload, email: aliasEmail });
        return retryRes.data?.data?.id;
      }
      throw new Error(`FiscalAPI ensureCustomer failed: ${JSON.stringify(e.response?.data)}`);
    }
  }

  // --- GESTIÓN DE PRODUCTOS ---
  async ensureProduct(item: any): Promise<string> {
    const description = item.description;
    const unitPrice = item.unitPrice;
    try {
      const res = await this.client.get("/products", { params: { pageNumber: 1, pageSize: 50 } });
      const found = res.data?.data?.items?.find(
        (p: any) =>
          p.description?.toLowerCase() === description.toLowerCase() &&
          Math.abs(Number(p.unitPrice) - Number(unitPrice)) < 0.01
      );
      if (found) return found.id;
    } catch (e) { }

    const productPayload = {
      description,
      unitPrice,
      satUnitMeasurementId: item.unitCode || "H87",
      satTaxObjectId: "02",
      satProductCodeId: item.productKey || "01010101",
      productTaxes: [{ taxId: "002", rate: 0.16, taxFlagId: "T", taxTypeId: "Tasa" }]
    };
    const createRes = await this.client.post("/products", productPayload);
    return createRes.data?.data?.id;
  }

  // --- LEER CERTIFICADOS ---
  private getTaxCredentials() {
    try {
      const certPath = path.join(process.cwd(), 'certs', 'testing.cer'); //TODO: cambiar el nombre a las del certificado
      const keyPath = path.join(process.cwd(), 'certs', 'testing.key');  //TODO: cambiar el nombre a las del certificado

      if (!fs.existsSync(certPath)) throw new Error(`No se encuentra ${certPath}`);
      if (!fs.existsSync(keyPath)) throw new Error(`No se encuentra ${keyPath}`);

      const certificate = fs.readFileSync(certPath, { encoding: 'base64' });
      const privateKey = fs.readFileSync(keyPath, { encoding: 'base64' });

      return {
        Certificate: certificate,
        PrivateKey: privateKey,
        Password: "12345678a"
      };
    } catch (error) {
      console.error("❌ Error CRÍTICO leyendo certificados:", error);
      throw error;
    }
  }

  // --- EMISIÓN DE FACTURA ---
  async issue(payload: BillingPayload, idempotencyKey: string): Promise<IssueResult> {
    try {
      await this.ensureCustomer(payload.customer);

      const fiscalItems = [];
      for (const item of payload.items) {
        const taxRate = 0.16;
        const priceWithTax = Number(item.unitPrice);
        const unitPriceBase = Number((priceWithTax / (1 + taxRate)).toFixed(6));
        const amountBase = Number((unitPriceBase * item.quantity).toFixed(2));
        const taxAmount = Number((amountBase * taxRate).toFixed(2));

        fiscalItems.push({
          ItemCode: item.productKey || "01010101",
          Quantity: item.quantity,
          UnitOfMeasurementCode: item.unitCode || "E48",
          Description: item.description,
          UnitPrice: unitPriceBase,
          TaxObjectCode: "02",
          ItemSku: `SKU-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          Discount: 0,

          ItemTaxes: [
            {
              TaxCode: "002",
              TaxTypeCode: "Tasa",
              TaxRate: "0.160000" as any,
              TaxFlagCode: "T",
              Base: amountBase,
              Amount: taxAmount
            }
          ]
        });
      }

      const creds = this.getTaxCredentials();
      const invoiceData = {
        VersionCode: "4.0",
        Series: payload.series || "F",
        Folio: payload.folio,
        Date: new Date().toISOString(),
        PaymentFormCode: payload.paymentForm || "03",
        PaymentMethodCode: payload.paymentMethod || "PUE",
        CurrencyCode: payload.currency || "MXN",
        TypeCode: "I",
        ExpeditionZipCode: "42501",
        ExchangeRate: payload.exchangeRate || 1,
        ExportCode: "01",

        Issuer: {
          Tin: "EKU9003173C9",
          LegalName: "ESCUELA KEMPER URGATE",
          TaxRegimeCode: "601",
          TaxCredentials: [
            { FileType: 0, Base64File: creds.Certificate, Password: creds.Password },
            { FileType: 1, Base64File: creds.PrivateKey, Password: creds.Password }
          ]
        },

        Recipient: {
          Tin: (payload.customer as any).rfc || (payload.customer as any).taxId || (payload.customer as any).tax_id,
          LegalName: (payload.customer as any).name || (payload.customer as any).legal_name || "Cliente General",
          TaxRegimeCode: (payload.customer as any).taxRegime || (payload.customer as any).taxSystem || "616",
          ZipCode: (payload.customer as any).address?.zip || "00000",
          CfdiUseCode: (payload.customer as any).cfdiUse || "S01"
        },

        Items: fiscalItems
      };

      // console.log("Payload a enviar:", JSON.stringify({
      //   ...invoiceData,
      //   Issuer: { ...invoiceData.Issuer, TaxCredentials: "[OCULTO]" }
      // }, null, 2));

      const response = await this.client.post("/invoices", invoiceData);
      const data = response.data?.data;

      console.log("Factura emitida:", data.uuid);

      try {
        const customerEmail = (payload.customer as any).email;
        
        if (customerEmail && customerEmail !== "cliente@sin-email.com") {
             console.log(`Iniciando envío automático a: ${customerEmail}`);
             await this.sendEmail(data.id, customerEmail);
             
        } else {
             console.log("No se envió correo: Cliente sin email válido.");
        }
      } catch (emailErr) {
        console.warn("Advertencia: Factura creada, pero el envío de correo falló:", emailErr);
      }
      
      return {
        uuid: data.uuid,
        providerInvoiceId: data.id,
        status: "valid",
        rawResponse: response.data
      };

    } catch (err: any) {
      console.error("Error FiscalAPI Issue:", JSON.stringify(err.response?.data || err.message));
      throw new Error(`FiscalAPI Timbrado Error: ${JSON.stringify(err.response?.data || err.message)}`);
    }
  }

  async cancel(id: string, motive: string, substitutionUuid?: string): Promise<any> { return {}; }

  // --- DESCARGA DE ARCHIVOS (PDF/XML) ---
  async download(providerInvoiceId: string, format: "pdf" | "xml"): Promise<Buffer> {
    try {

      if (format === "xml") {
        const response = await this.client.get(`/invoices/${providerInvoiceId}/xml`, {
            responseType: 'arraybuffer'
        });
        return response.data;

      } else {
        const response = await this.client.post(`/invoices/pdf`, {
            invoiceId: providerInvoiceId
        });

        const pdfBase64 = response.data?.data?.base64File;
        if (!pdfBase64) throw new Error("La API no devolvió el base64File del PDF");
        return Buffer.from(pdfBase64, 'base64');
      }

    } catch (err: any) {
      console.error(`Error descargando ${format}:`, err.response?.data || err.message);
      throw new Error(`Error al descargar ${format}: ${JSON.stringify(err.response?.data || err.message)}`);
    }
  }

  // --- ENVÍO POR CORREO ---
  async sendEmail(providerInvoiceId: string, email?: string): Promise<any> {
    try {
      if (!email) {
        console.warn("No hay email destinatario, se omite el envío.");
        return { success: false, message: "No email provided" };
      }
      const xmlBuffer = await this.download(providerInvoiceId, "xml");
      const pdfBuffer = await this.download(providerInvoiceId, "pdf");
      const mailer = new MailerService();
      await mailer.sendInvoice(email, xmlBuffer, pdfBuffer, providerInvoiceId);
      return { success: true };

    } catch (err: any) {
      console.error("Error en flujo de envío de correo:", err.message);
      return { success: false, error: err.message };
    } 
  }

}