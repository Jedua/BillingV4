import axios from "axios";
import * as dotenv from "dotenv";

dotenv.config();

const API_KEY = process.env.FISCAL_API;
const TENANT_KEY = process.env.FISCAL_TENANT_KEY; 
const BASE_URL = process.env.BASE_FISCALAPI;

if (!API_KEY || !TENANT_KEY || !BASE_URL) {
  console.error("❌ Faltan variables de entorno: FISCAL_API, FISCAL_TENANT_KEY, BASE_FISCALAPI");
  process.exit(1);
}

const client = axios.create({
  baseURL: BASE_URL,
  headers: {
    "X-API-KEY": API_KEY,
    "X-TENANT-KEY": TENANT_KEY
  }
});

async function testConnection() {
  try {
    const res = await client.get("/people");
    console.log("Conexión exitosa a FiscalAPI");
  } catch (err: any) {
    console.error("❌ Error al conectar con FiscalAPI:");
    console.error(err?.response?.data || err.message);
  }
}

testConnection();
