import { authJwt, requireScopes } from "./authJwt";
import { Request, Response, NextFunction } from "express";

export function ensureAuth(scopes: string[] = []) {
  const chain = [authJwt] as Array<(req: Request, res: Response, next: NextFunction) => any>;
  if (scopes.length) chain.push(requireScopes(scopes));
  return chain;
}
