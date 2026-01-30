import { ProviderAuth } from "../../../models";
import { BillingProvider } from "./BillingProvider";
import { FacturapiAdapter } from "./FacturapiAdapter";
import { FiscalApiAdapter } from "./FiscalApiAdapter";

// 🔒 Variables de entorno para las URLs base
const FACTURAPI_URL = process.env.BASE_FACTURAPI!;
const FISCALAPI_URL = process.env.BASE_FISCALAPI!;

export class ProviderFactory {
  /** Devuelve el proveedor primario habilitado del tenant */
  static async getPrimary(tenantId: number): Promise<BillingProvider> {
    const rows = await ProviderAuth.findAll({
      where: { IdTenant: tenantId, Enable: 1 },
      order: [["IsPrimary", "DESC"], ["IdProviderAuth", "ASC"]],
      raw: true
    }) as any[];

    if (!rows || rows.length === 0) {
      throw Object.assign(new Error("No provider configured"), { status: 422 });
    }

    const pa = rows.find(r => r.IsPrimary === 1) ?? rows[0];
    return pa.Provider === "FACTURAPI"
      ? new FacturapiAdapter(pa.ApiKey, FACTURAPI_URL)
      : new FiscalApiAdapter(pa.ApiKey, FISCALAPI_URL);
  }

  /** Devuelve un proveedor alterno distinto de excludeProvider, o null si no hay */
  static async getFallback(
    tenantId: number,
    excludeProvider: "FACTURAPI" | "FISCALAPI"
  ): Promise<BillingProvider | null> {
    const rows = await ProviderAuth.findAll({
      where: { IdTenant: tenantId, Enable: 1 },
      order: [["IsPrimary", "DESC"], ["IdProviderAuth", "ASC"]],
      raw: true
    }) as any[];

    if (!rows || rows.length === 0) return null;

    const other = rows.find(r => r.Provider !== excludeProvider);
    if (!other) return null;

    return other.Provider === "FACTURAPI"
      ? new FacturapiAdapter(other.ApiKey, FACTURAPI_URL)
      : new FiscalApiAdapter(other.ApiKey, FISCALAPI_URL);
  }

  static async get(
    providerName: "FACTURAPI" | "FISCALAPI",
    tenantId: number
  ): Promise<BillingProvider> {
    const row = await ProviderAuth.findOne({
      where: {
        IdTenant: tenantId,
        Provider: providerName,
        Enable: 1
      },
      order: [["IsPrimary", "DESC"], ["IdProviderAuth", "ASC"]],
      raw: true
    }) as any;

    if (!row) {
      throw Object.assign(new Error(`No está configurado el proveedor ${providerName}`), { status: 404 });
    }

    return providerName === "FACTURAPI"
      ? new FacturapiAdapter(row.ApiKey, FACTURAPI_URL)
      : new FiscalApiAdapter(row.ApiKey, FISCALAPI_URL);
  }

  /** Regresa { primary, secondary } ya instanciados para el tenant */
  async forTenant(tenantId: number): Promise<{
    primary: BillingProvider;
    secondary: BillingProvider | null;
  }> {
    const rows = await ProviderAuth.findAll({
      where: { IdTenant: tenantId, Enable: 1 },
      order: [["IsPrimary", "DESC"], ["IdProviderAuth", "ASC"]],
      raw: true
    }) as any[];

    if (!rows || rows.length === 0) {
      throw Object.assign(new Error("No provider configured"), { status: 422 });
    }

    const primaryRow = rows.find(r => r.IsPrimary === 1) ?? rows[0];
    const secondaryRow = rows.find(r => r.Provider !== primaryRow.Provider);

    const primary =
      primaryRow.Provider === "FACTURAPI"
        ? new FacturapiAdapter(primaryRow.ApiKey, FACTURAPI_URL)
        : new FiscalApiAdapter(primaryRow.ApiKey, FISCALAPI_URL);

    const secondary = secondaryRow
      ? (secondaryRow.Provider === "FACTURAPI"
        ? new FacturapiAdapter(secondaryRow.ApiKey, FACTURAPI_URL)
        : new FiscalApiAdapter(secondaryRow.ApiKey, FISCALAPI_URL))
      : null;

    return { primary, secondary };
  }

}
