// src/validators/customer.schemas.ts
import { z } from "zod";

export const RfcRegex = /^[A-Z&Ñ]{3,4}\d{6}[A-Z0-9]{3}$/i;
export const TaxRegimeRegex = /^\d{3}$/; // SAT típico: "601", "612", etc.

export const CustomerInlineSchema = z.object({
  rfc: z.string().regex(RfcRegex, "RFC inválido"),
  name: z.string().min(2),
  taxRegime: z.string().regex(TaxRegimeRegex, "Régimen inválido (3 dígitos)"),
  email: z.string().email().optional(),
  // objeto libre tipo JSON { calle, cp, colonia, etc. }
  address: z.record(z.string(), z.any()).optional(),
});

export const CustomerInputSchema = z.union([
  z.object({ customerId: z.coerce.number().int().positive() }),
  CustomerInlineSchema
]);

export type CustomerInline = z.infer<typeof CustomerInlineSchema>;
export type CustomerInput = z.infer<typeof CustomerInputSchema>;
