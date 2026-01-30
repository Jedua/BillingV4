import dotenv from "dotenv";
dotenv.config();

const num = (v: any, def: number) => (v !== undefined ? Number(v) : def);
const bool = (v: any, def = false) => {
  if (v === undefined) return def;
  return ["1", "true", "yes", "on"].includes(String(v).toLowerCase());
};

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: num(process.env.PORT, 4000),
  serverPort: num(process.env.SERVER_PORT, 4000),
  urlEnv: process.env.URL_ENV ?? "http://localhost:4000",
  urlEnvFront: process.env.URL_ENV_FRONT ?? "http://localhost:4200",

  db: {
    dialect: (process.env.DB_DIALECT ?? "mariadb") as "mariadb" | "mysql",
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: num(process.env.DB_PORT, 3306),
    user: process.env.DB_USER ?? "root",
    pass: process.env.DB_PASSWORD ?? "",
    name: process.env.DB_NAME ?? "billing_v3",
    pool: {
      max: num(process.env.DB_POOL_MAX, 10),
      min: num(process.env.DB_POOL_MIN, 0),
      acquire: num(process.env.DB_POOL_ACQUIRE, 60000),
      idle: num(process.env.DB_POOL_IDLE, 10000),
    },
  },

  jwt: {
    secret: process.env.JWT_SECRET ?? "change_me",
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? "change_me_refresh",
    expiresIn: process.env.JWT_EXPIRES_IN ?? "1h",
  },

  facturapi: {
    env: process.env.FACTURAPI_ENV ?? "sandbox", // sandbox|production
    keyTest: process.env.FACTURAPI_KEY ?? "",
    keyProd: process.env.FACTURAPI_KEY ?? "", // opcional (prod)
    taxSystem: process.env.TAX_SYSTEM ? String(process.env.TAX_SYSTEM) : "601",
    base: "https://www.facturapi.io/v2",
  },

  fiscalapi: {
    // Renombramos FISCAL_API -> FISCALAPI_KEY para consistencia
    key: process.env.FISCALAPI_KEY ?? process.env.FISCAL_API ?? "",
    base: process.env.FISCALAPI_BASE ?? "https://api.fiscalapi.mx",
  },

  mail: {
    from: process.env.MAIL_FROM ?? "no-reply@example.com",
    host: process.env.MAIL_HOST ?? "smtp.office365.com",
    port: num(process.env.MAIL_PORT, 587),
    user: process.env.MAIL_USERNAME ?? "",
    pass: process.env.MAIL_PASSWORD ?? "",
    secure: bool(process.env.MAIL_SECURE, false), // normalmente false para 587 (STARTTLS)
  },
};
