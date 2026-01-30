import { z } from "zod";

export const TokenSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  // CAMBIO V4: tenantId ahora es UUID (string), no number
  tenantId: z.string().uuid({ message: "El tenantId debe ser un UUID válido" }) 
});

export const RefreshSchema = z.object({
  refreshToken: z.string().min(1)
});