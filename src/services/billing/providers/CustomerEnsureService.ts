import { Customer } from "../../../models";
import { ProviderFactory } from "./ProviderFactory";

type CustomerInput = {
  rfc: string;
  name: string;
  taxRegime: string;
  email?: string;
  address?: Record<string, any>;
  cfdiUse?: string;
};

type EnsureResult = {
  idCustomer: number;
  providerRefs: Record<string, string>;
  updated: boolean;
};

export class CustomerEnsureService {
  private factory: ProviderFactory;

  constructor() {
    this.factory = new ProviderFactory();
  }

  // async ensure(tenantId: number, input: CustomerInput): Promise<EnsureResult> {

  //   let customer = await Customer.findOne({ where: { IdTenant: tenantId, RFC: input.rfc } });
  //   let refs: Record<string, string> = {};

  //   if (!customer) {
  //     // Busca primero en Facturapi, crea pending en FiscalAPI
  //     const { primary, secondary } = await this.factory.forTenant(tenantId);
  //     let facturapiId: string | null = null;

  //     let facturapi: any = (primary?.name === "FACTURAPI") ? primary : (secondary?.name === "FACTURAPI") ? secondary : null;
  //     if (facturapi && typeof facturapi.findCustomerByRFC === "function") {
  //       const remote = await facturapi.findCustomerByRFC(input.rfc);
  //       if (remote?.id) {
  //         facturapiId = remote.id;
  //       }
  //     }
  //     if (facturapiId) refs["FACTURAPI"] = facturapiId;
  //     refs["FISCALAPI"] = "pending";

  //     customer = await Customer.create({
  //       IdTenant: tenantId,
  //       RFC: input.rfc,
  //       Name: input.name,
  //       Email: input.email ?? null,
  //       TaxRegime: input.taxRegime,
  //       AddressJSON: input.address ? JSON.stringify(input.address) : null,
  //       ProviderCustomerRef: Object.keys(refs).length ? JSON.stringify(refs) : null,
  //     });

  //   } else {
  //     refs = customer.ProviderCustomerRef ? JSON.parse(customer.ProviderCustomerRef) : {};

  //     const updates: any = {};
  //     if (customer.Name !== input.name) updates.Name = input.name;
  //     if (customer.Email !== input.email) updates.Email = input.email ?? null;
  //     if (customer.TaxRegime !== input.taxRegime) updates.TaxRegime = input.taxRegime;
  //     const newAddr = input.address ? JSON.stringify(input.address) : null;
  //     if (customer.AddressJSON !== newAddr) updates.AddressJSON = newAddr;

  //     // FISCALAPI sync if pending
  //     if (refs["FISCALAPI"] === "pending" || !refs["FISCALAPI"]) {
  //       const { primary, secondary } = await this.factory.forTenant(tenantId);
  //       let fiscalapi: any = (primary?.name === "FISCALAPI") ? primary : (secondary?.name === "FISCALAPI") ? secondary : null;
  //       if (fiscalapi && typeof fiscalapi.ensureCustomer === "function") {
  //         try {
  //           const fiscalapiId = await fiscalapi.ensureCustomer({
  //             ...input,
  //             cfdiUse: input.cfdiUse || "G03",
  //           });
  //           if (fiscalapiId) {
  //             refs["FISCALAPI"] = fiscalapiId;
  //           }
  //         } catch (err: any) {
  //           console.error("[CUSTOMER SYNC ERROR] FISCALAPI:", err?.message || err);
  //         }
  //       }
  //     }

  //     // FACTURAPI sync if pending
  //     if (refs["FACTURAPI"] === "pending" || !refs["FACTURAPI"]) {
  //       const { primary, secondary } = await this.factory.forTenant(tenantId);
  //       let facturapi: any = (primary?.name === "FACTURAPI") ? primary : (secondary?.name === "FACTURAPI") ? secondary : null;
  //       if (facturapi && typeof facturapi.ensureCustomer === "function") {
  //         try {
  //           console.log("[CustomerEnsureService] Creando cliente en FACTURAPI...");
  //           const facturapiId = await facturapi.ensureCustomer(input);
  //           if (facturapiId) {
  //             refs["FACTURAPI"] = facturapiId;
  //             console.log("[CustomerEnsureService] Cliente creado en FACTURAPI:", facturapiId);
  //           }
  //         } catch (err: any) {
  //           console.error("[CUSTOMER SYNC ERROR] FACTURAPI:", err?.message || err);
  //         }
  //       }
  //     }

  //     if (Object.keys(updates).length > 0) {
  //       await customer.update(updates);
  //     }
  //   }

  //   // Actualiza referencias si cambiaron
  //   const newRefs = Object.keys(refs).length > 0 ? JSON.stringify(refs) : null;
  //   const updated = customer.ProviderCustomerRef !== newRefs;
  //   if (updated) {
  //     await customer.update({ ProviderCustomerRef: newRefs });
  //     console.log("[CustomerEnsureService] ProviderCustomerRef actualizado:", refs);
  //   }

  //   return {
  //     idCustomer: customer.IdCustomer,
  //     providerRefs: refs,
  //     updated,
  //   };
  // }
}
