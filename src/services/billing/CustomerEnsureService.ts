import { CustomerInput, CustomerInline, CustomerInputSchema } from "../../validators/customer.schemas";
import { Customer } from "../../models";
import { ProviderFactory } from "./providers/ProviderFactory";
import { FacturapiAdapter } from "./providers/FacturapiAdapter";
import { FiscalApiAdapter } from "./providers/FiscalApiAdapter";

type EnsureResult = {
  idCustomer: number;
  facturapiId?: string;
  fiscalapiId?: string;
  pending?: { FISCALAPI?: { lastError: string; at: string } };
  data: CustomerInline; // normalizado
};

export class CustomerEnsureService {

  async ensure(tenantId: number, input: CustomerInput): Promise<EnsureResult> {
    // 1) Normalizar/obtener datos base
    const normalized = await this.resolveBaseCustomer(tenantId, input);

    // 2) Upsert en nuestra BD por (tenant, RFC)
    const [dbCustomer] = await Customer.findOrCreate({
      where: { IdTenant: tenantId, RFC: normalized.rfc },
      defaults: {
        IdTenant: tenantId,
        RFC: normalized.rfc,
        Name: normalized.name,
        Email: normalized.email ?? null,
        TaxRegime: normalized.taxRegime,
        AddressJSON: normalized.address ? JSON.stringify(normalized.address) : null,
        ProviderCustomerRef: JSON.stringify({})
      }
    });

    // 3) Leer refs actuales
    let refs: any = {};
    try {
      refs = dbCustomer.ProviderCustomerRef ? JSON.parse(dbCustomer.ProviderCustomerRef as any) : {};
    } catch {
      refs = {};
    }

    // 4) Facturapi (OBLIGATORIO)
    const facturapiAdapter = await ProviderFactory.get("FACTURAPI", tenantId);
    const facturapiId = await this.upsertOnFacturapi("FACTURAPI", facturapiAdapter, normalized, refs?.FACTURAPI);
    if (!facturapiId) {
      throw Object.assign(new Error("No se pudo asegurar cliente en Facturapi"), { status: 502 });
    }
    refs.FACTURAPI = facturapiId;

    // 5) FiscalAPI (BEST-EFFORT)
    let pending: EnsureResult["pending"] | undefined;
    const fiscalapiAdapter = await ProviderFactory.get("FISCALAPI", tenantId);
    if (fiscalapiAdapter) {
      try {
        const fiscalapiId = await this.upsertOnFiscalApi("FISCALAPI", fiscalapiAdapter, normalized, refs?.FISCALAPI);
        if (fiscalapiId) refs.FISCALAPI = fiscalapiId;
      } catch (e: any) {
        pending = {
          FISCALAPI: {
            lastError: e?.message || "unknown",
            at: new Date().toISOString()
          }
        };
        refs.FISCALAPI = { pending: true, ...pending.FISCALAPI };
      }
    }

    // 6) Guardar todo (incluyendo ProviderCustomerRef actualizado)
    await dbCustomer.update({
      Name: normalized.name,
      Email: normalized.email ?? null,
      TaxRegime: normalized.taxRegime,
      AddressJSON: normalized.address ? JSON.stringify(normalized.address) : null,
      ProviderCustomerRef: JSON.stringify(refs)
    });

    return {
      idCustomer: dbCustomer.IdCustomer,
      facturapiId: typeof refs.FACTURAPI === "string" ? refs.FACTURAPI : undefined,
      fiscalapiId: typeof refs.FISCALAPI === "string" ? refs.FISCALAPI : undefined,
      pending,
      data: normalized
    };
  }

  // === helpers ===

  private async resolveBaseCustomer(tenantId: number, input: CustomerInput): Promise<CustomerInline> {
    const parsed = CustomerInputSchema.parse(input);

    if ("customerId" in parsed) {
      const c = await Customer.findOne({
        where: { IdTenant: tenantId, IdCustomer: parsed.customerId }
      });
      if (!c) throw Object.assign(new Error("Customer not found"), { status: 404 });

      let address: any;
      try {
        address = c.AddressJSON ? JSON.parse(c.AddressJSON as any) : undefined;
      } catch {
        address = undefined;
      }

      return {
        rfc: c.RFC,
        name: c.Name,
        taxRegime: c.TaxRegime,
        email: c.Email ?? undefined,
        address
      };
    }

    return parsed;
  }

  private async upsertOnFacturapi(providerName: "FACTURAPI", adapter: any, data: CustomerInline, existingId?: string) {
    if (adapter?.ensureCustomer) {
      return await adapter.ensureCustomer(data, existingId);
    }
    return existingId;
  }

  private async upsertOnFiscalApi(providerName: "FISCALAPI", adapter: any, data: CustomerInline, existingId?: string) {
    if (adapter?.ensureCustomer) {
      return await adapter.ensureCustomer(data, existingId);
    }
    return existingId;
  }
}

export class CustomerService {
  static async getAllCustomers() {
    const facturapi = new FacturapiAdapter(process.env.FACTURAPI_KEY);
    const fiscalapi = new FiscalApiAdapter(
      process.env.FISCAL_API!,
      process.env.BASE_FISCALAPI!
    );

    try {
      const customers = await facturapi.listCustomers();
      return {
        provider: "FACTURAPI",
        customers
      };
    } catch (err: any) {
      console.warn("[FACTURAPI ERROR] Falló al obtener clientes.", {
        message: err.message,
        status: err?.response?.status,
        data: err?.response?.data
      });

      try {
        const customers = await fiscalapi.listPeople();
        return {
          provider: "FISCALAPI",
          customers
        };
      } catch (err2: any) {
        console.error("[FISCALAPI ERROR]", {
          message: err2.message,
          status: err2?.response?.status,
          data: err2?.response?.data
        });
        throw new Error("No se pudo obtener clientes de ningún proveedor");
      }
    }
  }
}

export const customerEnsureService = new CustomerEnsureService();
