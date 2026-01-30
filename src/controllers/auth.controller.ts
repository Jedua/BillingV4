import { Request, Response, NextFunction } from "express";
import { authService } from "../services/auth/auth.service";
import { TokenSchema, RefreshSchema } from "../validators/auth.schemas";

export async function token(req: Request, res: Response, next: NextFunction) {
  try {
    // Validar que venga el tenantId como string/uuid
    const { email, password, tenantId } = TokenSchema.parse(req.body);
    const data = await authService.login(email, password, tenantId);
    res.json(data);
  } catch (err) { next(err); }
}

export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const { refreshToken } = RefreshSchema.parse(req.body);
    const data = await authService.refresh(refreshToken);
    res.json(data);
  } catch (err) { next(err); }
}

export async function revoke(req: Request, res: Response, next: NextFunction) {
  try {
    const user = (req as any).user;
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    
    // CORRECCIÓN V4: user.sub y user.tenantId son UUIDs (Strings). 
    // Quitamos 'Number()'
    const out = await authService.revokeAll(user.sub, user.tenantId);
    res.json(out);
  } catch (err) { next(err); }
}