import { Sequelize } from "sequelize";
import { env } from "./env";

export const sequelize = new Sequelize(env.db.name, env.db.user, env.db.pass, {
  host: env.db.host,
  port: env.db.port,
  dialect: env.db.dialect,
  logging: env.nodeEnv === "development" ? console.log : false,
  pool: {
    max: env.db.pool.max,
    min: env.db.pool.min,
    acquire: env.db.pool.acquire,
    idle: env.db.pool.idle,
  },
  timezone: "+00:00",
});
