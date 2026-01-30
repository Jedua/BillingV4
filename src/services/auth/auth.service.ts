import bcrypt from "bcryptjs";
import jwt, { Secret, SignOptions } from "jsonwebtoken";
import { env } from "../../config/env";
import { v4 as uuid } from "uuid";
import { sequelize } from "../../config/db";
import { User } from "../../models"; 
import { QueryTypes } from "sequelize"; // <--- IMPORTANTE PARA MARIADB

const ACCESS_SECRET: Secret = env.jwt.secret || "secret_default";
const REFRESH_SECRET: Secret = env.jwt.refreshSecret || "refresh_secret_default";
const ACCESS_OPTS: SignOptions = { expiresIn: "4h" }; 
const REFRESH_OPTS: SignOptions = { expiresIn: "7d" };

export class AuthService {

  // V4: tenantId es string (UUID)
  async login(email: string, password: string, tenantId: string) {
    
    // 1. Buscar usuario
    const user = await User.findOne({ where: { email } });
    if (!user) this._boom(401, "Credenciales inválidas");

    // 2. Verificar password
    const storedPassword = user.getDataValue('password');
    const ok = await bcrypt.compare(password, storedPassword);
    if (!ok) this._boom(401, "Credenciales inválidas");

    // 3. Verificar vinculación al Tenant
    const userId = user.getDataValue('id');

    // CORRECCIÓN MARIADB: Usamos QueryTypes.SELECT
    // 3. Verificar vinculación al Tenant
    // FIX: Agregamos ': any' al final de la declaración para romper la inferencia estricta de tupla
    const linkedUsers: any = await sequelize.query(
      `SELECT * FROM tenant_users WHERE user_id = ? AND tenant_id = ? LIMIT 1`,
      { 
        replacements: [userId, tenantId], 
        type: QueryTypes.SELECT 
      }
    );
    
    // Al ser 'any', ya no chocará con la validación de longitud
    if (!linkedUsers || linkedUsers.length === 0) {
      this._boom(403, "El usuario no pertenece a esta organización");
    }
    
    if (!linkedUsers || linkedUsers.length === 0) {
      this._boom(403, "El usuario no pertenece a esta organización");
    }

    // 4. Obtener Roles y Scopes
    // CORRECCIÓN MARIADB: QueryTypes.SELECT devuelve el array directo
    const permissions: any[] = await sequelize.query(`
      SELECT 
        r.name as role_name,
        s.name as scope_name
      FROM tenant_user_roles tur
      JOIN roles r ON r.id = tur.role_id
      LEFT JOIN role_scopes rs ON rs.role_id = r.id
      LEFT JOIN scopes s ON s.id = rs.scope_id
      WHERE tur.user_id = ? AND tur.tenant_id = ?
    `, { 
      replacements: [userId, tenantId],
      type: QueryTypes.SELECT // <--- Evita el error de 'meta'
    });

    // Filtrar duplicados
    const roleNames = [...new Set(permissions.map((p: any) => p.role_name).filter(Boolean))];
    const scopeNames = [...new Set(permissions.map((p: any) => p.scope_name).filter(Boolean))];

    // 5. Generar Tokens
    const payload = { sub: userId, tenantId, role: roleNames, scopes: scopeNames };
    const accessToken = jwt.sign(payload, ACCESS_SECRET, ACCESS_OPTS);

    const jti = uuid(); // ID único para el refresh token
    const refreshToken = jwt.sign({ sub: userId, tenantId, jti }, REFRESH_SECRET, REFRESH_OPTS);

    // 6. Guardar sesión en DB
    // Las consultas INSERT no necesitan type SELECT, pero sí replacements
    await sequelize.query(
      `INSERT INTO auth_sessions (id, user_id, tenant_id, refresh_token_id, expires_at, revoked, created_at)
       VALUES (?, ?, ?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 DAY), 0, NOW())`,
      { replacements: [uuid(), userId, tenantId, jti] }
    );

    return {
      accessToken,
      refreshToken,
      tokenType: "Bearer",
      expiresIn: "4h", 
      user: {
        id: userId,
        email: user.getDataValue('email'),
        name: user.getDataValue('name'),
        tenantId,
        roles: roleNames,
        scopes: scopeNames
      }
    };
  }

  async refresh(refreshToken: string) {
    let decoded: any;
    try { decoded = jwt.verify(refreshToken, REFRESH_SECRET); }
    catch { this._boom(401, "Refresh token inválido"); }

    const { sub, tenantId, jti } = decoded || {};
    if (!sub || !tenantId || !jti) this._boom(401, "Token malformado");

    // Verificar sesión en DB V4
    // CORRECCIÓN MARIADB: QueryTypes.SELECT y tomar el primer elemento
    const sessions: any[] = await sequelize.query(
      `SELECT * FROM auth_sessions WHERE refresh_token_id = ? LIMIT 1`,
      { 
        replacements: [jti], 
        type: QueryTypes.SELECT 
      }
    );
    const sess = sessions[0];

    if (!sess) this._boom(401, "Sesión no encontrada");
    if (sess.revoked) this._boom(401, "Sesión revocada");
    
    const expiresAt = new Date(sess.expires_at || sess.ExpiresAt);
    if (expiresAt.getTime() < Date.now()) this._boom(401, "Sesión expirada");

    // Recalcular permisos
    const permissions: any[] = await sequelize.query(`
      SELECT r.name as role_name, s.name as scope_name
      FROM tenant_user_roles tur
      JOIN roles r ON r.id = tur.role_id
      LEFT JOIN role_scopes rs ON rs.role_id = r.id
      LEFT JOIN scopes s ON s.id = rs.scope_id
      WHERE tur.user_id = ? AND tur.tenant_id = ?
    `, { 
      replacements: [sub, tenantId],
      type: QueryTypes.SELECT 
    });

    const roleNames = [...new Set(permissions.map((p: any) => p.role_name).filter(Boolean))];
    const scopeNames = [...new Set(permissions.map((p: any) => p.scope_name).filter(Boolean))];

    const accessPayload = { sub, tenantId, role: roleNames, scopes: scopeNames };
    const accessToken = jwt.sign(accessPayload, ACCESS_SECRET, ACCESS_OPTS);

    return { accessToken, tokenType: "Bearer", expiresIn: "4h" };
  }

  async revokeAll(userId: string, tenantId: string) {
    await sequelize.query(
      `UPDATE auth_sessions SET revoked = 1 WHERE user_id = ? AND tenant_id = ? AND revoked = 0`,
      { replacements: [userId, tenantId] }
    );
    return { ok: true };
  }

  private _boom(status: number, message: string): never {
    const e: any = new Error(message); e.status = status; throw e;
  }
}

export const authService = new AuthService();