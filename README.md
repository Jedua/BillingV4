# Billing V4 - Sistema de Facturación Híbrido (Facturapi + FiscalAPI)

> **Microservicio de Facturación Electrónica CFDI 4.0 de Alta Disponibilidad.**

Este sistema implementa una arquitectura de **doble proveedor** para garantizar el timbrado de facturas incluso ante fallos de terceros. Actúa como una capa de abstracción sobre **Facturapi** (Principal) y **FiscalAPI** (Respaldo).

## 📚 Documentación

- [Arquitectura y Diagramas](./docs/ARCHITECTURE.md) - Explicación visual del flujo de respaldo.
- [Requerimientos del Sistema](./docs/REQUIREMENTS.md) - Especificaciones funcionales y técnicas.
- [API Swagger](http://localhost:3000/api-docs) - Documentación interactiva de los Endpoints (disponible al ejecutar el servidor).

---

## 🚀 Características Principales

1.  **Failover Automático**: Si Facturapi falla, el sistema cambia automáticamente a FiscalAPI sin intervención del usuario.
2.  **Cálculo Inverso de Impuestos**: Acepta precios con IVA incluido y desglosa la base gravable automáticamente para evitar errores de centavos.
3.  **Gestión de Certificados**: Manejo seguro de CSD (.cer/.key) para timbrado autónomo en modo de respaldo.
4.  **Notificaciones**: Envío de facturas (XML + PDF) por correo electrónico utilizando un motor SMTP propio.

---

## 🛠️ Instalación y Configuración

### 1. Instalación de Dependencias

```bash
npm install
```

# Billing V4 - Sistema de Facturación Híbrido (Facturapi + FiscalAPI)

Para que el respaldo (FiscalAPI) funcione, debes crear una carpeta en la raíz y colocar tus Sellos Digitales (CSD). 
Facturapi NO requiere esto (los gestiona en su nube).

en el adaptador para Fiscal api hay que cambiar el segundo parametro con el nombre de las credenciales .cer y .key.
## Busca la carpeta 'certs' en la raíz del proyecto
- const certPath = path.join(process.cwd(), 'certs', 'testing.cer'); //TODO: cambiar el nombre a las del certificado
- const keyPath = path.join(process.cwd(), 'certs', 'testing.key');  //TODO: cambiar el nombre a las del certificado

# Estructura:
billing-v4/
├── src/
├── .env
├── package.json
└── certs/                 <-- REQUERIDO PARA FISCALAPI
    ├── testing.cer        <-- Tu archivo .cer (Renombrado)
    └── testing.key        <-- Tu archivo .key (Renombrado)

# 3. Variables de Entorno (.env)

### Facturapi (sandbox)
BASE_FACTURAPI=https://www.facturapi.io/v2
FACTURAPI_KEY=sk_test_....
FACTURAPI_ENV=sandbox
TAX_SYSTEM=601

### FiscalAPI (pruebas)
BASE_FISCALAPI=https://test.fiscalapi.com/api/v4
FISCAL_API=sk_test_...
FISCAL_TENANT_KEY=8ad8fd6...
FISCAL_ISSUER_ID=2a71321f-...

# Detalle Técnico de los Adaptadores
## A. FacturapiAdapter (Principal)

Es la implementación ligera. Delega la custodia de certificados y la validación compleja a la API de Facturapi. Si este falla, lanza una excepción que activa al adaptador B.

## B. FiscalApiAdapter (Respaldo Robusto)

Es la implementación compleja "Por Valores" que entra al rescate.

- ensureCustomer: Valida o crea el cliente en FiscalAPI (con alias de correo si es necesario).

- getTaxCredentials: Lee los archivos físicos /certs.

- issue: Construye el JSON V4 estricto, inyectando explícitamente datos del Emisor, Receptor y Credenciales para lograr el timbrado autónomo.

# Ejecución
Para iniciar el servidor:
´´´´bash
npm run dev
´´´´
### El servicio escuchará peticiones POST en /api/v1/billing/invoices.

## 🆚 Diferencias Clave: V3 vs V4

Esta versión representa una reingeniería mayor del módulo de facturación. A continuación, se detallan los cambios críticos respecto a la versión anterior:

| Característica | Versión 3 (Legacy) | Versión 4 (Actual) |
| :--- | :--- | :--- |
| **Arquitectura** | Proveedor Único (Punto único de fallo). | **Híbrida / Alta Disponibilidad:** Usa Facturapi como principal y FiscalAPI como respaldo automático (Failover). |
| **Cálculo de Impuestos** | Cálculo directo (Base * Tasa). Propenso a errores de centavos en totales. | **Cálculo Inverso:** Recibe `Total` (con IVA) y desglosa la base (`Total / 1.16`) para exactitud contable perfecta. |
| **Modo de Timbrado** | FiscalAPI "Por Referencia" (Certificados en Nube). | FiscalAPI **"Por Valores"** (Certificados Locales). Mayor seguridad y control del payload XML. |
| **Envío de Correo** | Dependiente de la API del proveedor (limitado). | **Motor SMTP Propio (Polyfill):** Sistema agnóstico que descarga XML/PDF y los envía vía `Nodemailer` (Gmail/Outlook). |
| **Gestión de PDF** | Generado por el proveedor. | **Híbrido:** Generado por Facturapi o solicitado explícitamente a FiscalAPI y procesado en memoria. |
| **Manejo de Errores** | Excepciones bloqueantes. | **Try/Catch Granular:** Si falla el correo, la factura se guarda como válida (no bloquea la operación). |

### 🔄 Flujo de Resiliencia V4
1.  **Intento A:** Se envía la petición a `Facturapi` (Librería oficial).
2.  **Validación:** Si hay éxito, se envía correo y termina.
3.  **Fallo Detectado:** Si Facturapi responde con error 500/Timeout.
4.  **Switch (Fallback):** El sistema cambia en a `FiscalApiAdapter`.
5.  **Ejecución B:** Se leen certificados locales (`/certs`), se firma el XML y se timbra "Por Valores".
6.  **Entrega:** Se genera el PDF manual y se envía por SMTP propio.