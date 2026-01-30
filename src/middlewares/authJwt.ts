import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

type JwtUser = {
  sub: string | number;
  tenantId: number;
  scopes?: string[];        // ej: ['billing:read','billing:write']
  role?: string;            // opcional
  iat?: number;
  exp?: number;
  [k: string]: any;
};

declare global {
  namespace Express {
    interface Request {
      user?: JwtUser;
    }
  }
}

/**
 * Middleware de autenticación:
 * - Requiere header Authorization: Bearer <token>
 * - Verifica firma y expiración
 * - Inyecta req.user
 */
export function authJwt(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) return res.status(401).json({ error: "Missing Bearer token" });

  try {
    const decoded = jwt.verify(token, env.jwt.secret) as JwtUser;
    if (!decoded?.sub || !decoded?.tenantId) {
      return res.status(403).json({ error: "Invalid token payload" });
    }
    req.user = decoded;
    next();
  } catch (e: any) {
    return res.status(403).json({ error: "Invalid or expired token" });
  }
}

/**
 * RBAC simple por scopes. Úsalo por ruta:
 *   router.post('/invoices', requireScopes(['billing:write']), handler)
 */
export function requireScopes(required: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const scopes = req.user?.scopes || [];
    const ok = required.every((s) => scopes.includes(s));
    if (!ok) return res.status(403).json({ error: "Insufficient scopes" });
    next();
  };
}

/**
 * Valida que el usuario tenga un tenantId válido (por si hay rutas multi-tenant).
 * Si quieres validar que coincida con un path param, pásalo como fn extra.
 */
export function requireTenant(assert?: (tenantId: number, req: Request) => boolean) {
  return (req: Request, res: Response, next: NextFunction) => {
    const t = req.user?.tenantId;
    if (!t) return res.status(403).json({ error: "Tenant not found in token" });
    if (assert && !assert(t, req)) return res.status(403).json({ error: "Tenant mismatch" });
    next();
  };
}
