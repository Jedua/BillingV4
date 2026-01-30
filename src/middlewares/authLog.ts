import { Request, Response, NextFunction } from "express";

export function authLog(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();

  // Datos que queremos loggear (sin PII sensible)
  const method = req.method;
  const path = req.originalUrl || req.url;
  const ip = (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress || "";
  const usr = req.user; // inyectado por authJwt si la ruta lo usa

  res.on("finish", () => {
    const ms = Date.now() - start;
    const status = res.statusCode;
    const log = {
      ts: new Date().toISOString(),
      method,
      path,
      status,
      ms,
      ip,
      user: usr ? {
        sub: usr.sub,
        tenantId: usr.tenantId,
        scopes: usr.scopes,
        role: usr.role
      } : null
    };
  });

  next();
}
