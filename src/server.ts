// src/server.ts
import dotenv from "dotenv";
dotenv.config();

import { env } from "./config/env";
import { sequelize } from "./config/db";
import { initModels } from "./models";
import app from "./app";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger";

async function bootstrap() {
  try {
    console.log("Conectando a DB…");
    await sequelize.authenticate();
    initModels(sequelize);
    console.log("DB conectada y modelos inicializados");

    // Documentación Swagger
    app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

    const PORT = env.port;
    app.listen(PORT, () => {
      console.log(`BillingServiceV4 corriendo en http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Error al inicializar:", err);
    process.exit(1);
  }
}

bootstrap();
