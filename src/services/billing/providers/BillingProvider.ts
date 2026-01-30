export interface BillingPayload {
  customer: {
    id?: string;
    name: string;
    rfc: string;
    cfdiUse: string;
    
    // --- ESTOS SON LOS CAMPOS QUE FALTABAN ---
    taxRegime: string;
    email: string;
    address?: {
      zip: string;
      street?: string;
      exterior?: string;
      interior?: string;
      neighborhood?: string;
      city?: string;
      municipality?: string;
      state?: string;
      country?: string;
    };
  };
  items: {
    productKey: string;
    unitCode: string;
    description: string;
    unitPrice: number;
    quantity: number;
    discount?: number;
    taxes?: Array<{
      type: "IVA" | "ISR" | "IEPS";
      rate: number;
      factor?: "Tasa" | "Cuota" | "Exento";
      withholding?: boolean;
    }>;
  }[];
  // --- CORRECCIÓN DE MONEDA ---
  currency?: string;
  exchangeRate?: number;
  paymentForm: string;
  paymentMethod: string;
  series?: string;
  folio?: string;
}

export interface IssueResult {
  uuid: string;
  providerInvoiceId: string;
  status: string;
  rawResponse: any;
}

export interface BillingProvider {
  ensureCustomer(customerData: any): Promise<string>;
  issue(payload: BillingPayload, idempotencyKey: string): Promise<IssueResult>;
  cancel(id: string, motive: string, substitutionUuid?: string): Promise<any>;
  download(providerInvoiceId: string, format: "pdf" | "xml"): Promise<any>;
  sendEmail(providerInvoiceId: string, email?: string): Promise<any>;
}