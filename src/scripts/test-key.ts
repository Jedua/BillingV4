import axios from 'axios';
import dotenv from 'dotenv';

// Cargar variables
dotenv.config();

async function testConnection() {
  const apiKey = process.env.FACTURAPI_KEY;

  console.log("---------------------------------------------------");
  console.log(" DIAGNÓSTICO DE LLAVE FACTURAPI");
  console.log("---------------------------------------------------");
  console.log(`Llave leída: ${apiKey?.substring(0, 10)}... (Longitud: ${apiKey?.length})`);

  if (!apiKey) {
    console.error("❌ ERROR: No hay API Key definida.");
    return;
  }

 try {
    // CORRECT URL: Plural 'organizations' and adding '/me'
    const response = await axios.get('https://www.facturapi.io/v2/organizations/me', { 
      auth: {
        username: apiKey,
        password: ''
      },
      headers: {
        'Content-Type': 'application/json'
      }
    });

    console.log("CONEXIÓN EXITOSA");
    // Note: The response structure usually wraps data in a 'legal' object or similar, 
    // but let's print the legal_name from the root or the legal object based on the YAML.
    const orgData = response.data;
    console.log("Organización:", orgData.legal?.legal_name || orgData.legal_name || "Nombre no encontrado");
    console.log("ID Org:", orgData.id);
    console.log("---------------------------------------------------");
    console.log("CONCLUSIÓN: Tu llave funciona perfecto. El problema es la librería 'facturapi'.");

  } catch (error: any) {
    console.log("CONEXIÓN FALLIDA");
    if (error.response) {
      console.error(`Status: ${error.response.status} ${error.response.statusText}`);
      console.error(`Respuesta:`, JSON.stringify(error.response.data, null, 2));
    } else {
      console.error(`Error: ${error.message}`);
    }
    console.log("---------------------------------------------------");
    console.log("CONCLUSIÓN: Tu llave es inválida o está revocada. Debes generar una nueva en Facturapi.io.");
  }
}

testConnection();