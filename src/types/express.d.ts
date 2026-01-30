import "express";

declare module "express-serve-static-core" {
  interface Request {
    user?: {
      sub: string | number;
      tenantId: number;
      scopes?: string[];
      role?: string;
      [k: string]: any;
    };
  }
}
