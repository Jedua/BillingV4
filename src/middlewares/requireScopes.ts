import { Request, Response, NextFunction } from "express";

export function requireScopes(requiredScopes: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    const tokenScopes: string[] = user?.scopes || [];

    const hasAllScopes = requiredScopes.every(scope => tokenScopes.includes(scope));
    if (!hasAllScopes) {
      return res.status(403).json({ error: { message: "Forbidden: missing required scopes" } });
    }

    next();
  };
}
