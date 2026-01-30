import { Request, Response, NextFunction } from "express";

export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  const status = Number(err?.status) || 500;

  // Intenta extraer detalle útil de Sequelize/MariaDB
  const dbDetail = err?.parent?.sqlMessage || err?.original?.sqlMessage || err?.message;
  const dbCode   = err?.parent?.code || err?.original?.code;
  const fields   = Array.isArray(err?.errors) ? err.errors.map((e: any) => e.message) : undefined;

  const payload: any = {
    error: {
      message: err?.message || "Internal error",
      status,
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
    },
  };

  // Adjunta lo que tengamos de la BD si aplica
  if (dbDetail) payload.error.dbDetail = dbDetail;
  if (dbCode)   payload.error.dbCode   = dbCode;
  if (fields)   payload.error.fields   = fields;

  // log completo en servidor
  // eslint-disable-next-line no-console
  console.error("[ERROR]", {
    message: err?.message,
    status,
    dbCode,
    dbDetail,
    fields,
    stack: err?.stack,
  });

  res.status(status).json(payload);
}
