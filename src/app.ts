import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import routes from "./routes/billing.routes";
import { errorHandler } from "./middlewares/errorHandler";
import { authLog } from "./middlewares/authLog";
import authRoutes from "./routes/auth.routes";
import customersRoute from "./routes/customers.routes";
const app = express();

app.use(cors());
app.use(helmet());
app.use(morgan("dev"));
app.use(express.json());

app.use("/api/v1/auth", authRoutes);
// Log de acceso (usuario si existe)
app.use(authLog);
app.use("/api/v1/auth", authRoutes);
// Rutas de billing
app.use("/api/v1/billing", routes);
app.use("/api/v1/billing/clients", customersRoute);
// Middleware global de errores
app.use(errorHandler);

export default app;
