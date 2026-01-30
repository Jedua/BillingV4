import { Request, Response, NextFunction } from "express";
import { RateLimiterMemory } from "rate-limiter-flexible";

const limiter = new RateLimiterMemory({
  points: 5,        // intentos permitidos
  duration: 60,     // por 60s
  blockDuration: 60 // bloquea 60s si excede
});

export async function rateLimitAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const key = `${req.ip}:${req.body?.email || "noemail"}`;
    await limiter.consume(key);
    next();
  } catch {
    res.status(429).json({ error: "Too many requests" });
  }
}
