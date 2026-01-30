// src/controllers/customers.controller.ts
import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { CustomerInlineSchema } from "../validators/customer.schemas";
import { CustomerEnsureService, CustomerService } from "../services/billing/CustomerEnsureService";

const CreateCustomerBody = CustomerInlineSchema;

export async function createOrSyncCustomer(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user || {};
    const tenantId = Number(user?.tenantId);
    if (!tenantId) {
      return res.status(401).json({ error: { message: "Unauthorized" } });
    }

    const body = CreateCustomerBody.parse(req.body);

    const service = new CustomerEnsureService();
    const out = await service.ensure(tenantId, {
      rfc: body.rfc,
      name: body.name,
      taxRegime: body.taxRegime,
      email: body.email,
      address: body.address || undefined,
    });

    return res.status(201).json({
      ok: true,
      idCustomer: out.idCustomer,
      providerRefs: (out as any).providerRefs, // workaround si TS sigue fallando
      updated: (out as any).updated,
    });
  } catch (err: any) {
    if (err?.name === "ZodError") {
      return res.status(400).json({ error: { message: "Invalid payload", details: err.errors } });
    }
    next(err);
  }
}

export const getAllCustomers = async (req: Request, res: Response) => {
  try {
    const result = await CustomerService.getAllCustomers();
    res.status(200).json(result);
  } catch (err) {
    console.error("[GET CUSTOMERS ERROR]", err);
    res.status(500).json({ message: "No se pudieron obtener los clientes" });
  }
};
