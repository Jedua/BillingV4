# Arquitectura del Sistema Billing V4

## Diagrama de Flujo de Respaldo (Fallback)

El siguiente diagrama ilustra cómo el `BillingService` orquesta la selección de proveedores para garantizar el timbrado.

```mermaid
graph TD
    Client[Cliente / Frontend] -->|POST /invoices| Controller[BillingController]
    Controller -->|Payload| Service[BillingService]
    
    subgraph "Núcleo de Facturación"
        Service -->|Intento 1| ProviderA[FacturapiAdapter]
        
        ProviderA -->|¿Éxito?| SuccessA{Sí}
        ProviderA -->|Error / Timeout| FailA{Fallo}
        
        FailA -->|Switch Automático| ProviderB[FiscalApiAdapter]
        
        subgraph "Modo Respaldo (FiscalAPI)"
            ProviderB -->|1. Leer Certs Locales| Disk[(Disco /certs)]
            ProviderB -->|2. Firmar XML| Sign[Firmador Interno]
            Sign -->|3. Timbrar| API_B[FiscalAPI Endpoint]
        end
    end

    SuccessA -->|UUID + XML| DB[(Base de Datos)]
    API_B -->|UUID + XML| DB
    
    DB -->|Respuesta Final| Controller
    Controller -->|201 Created| Client
```

## Componentes Principales

### 1. BillingController
Es la puerta de entrada. Se encarga de:
- Validar el token de autenticación (JWT).
- Validar la estructura básica del JSON (Zod/Manual).
- Delegar la lógica de negocio al servicio.

### 2. BillingService (Orquestador)
Es el corazón del sistema. No conoce los detalles de implementación de cada API, solo sabe que existen proveedores que cumplen la interfaz `BillingProvider`.
- Implementa el patrón **Strategy** para intercambiar proveedores.
- Maneja la lógica de reintentos (Retry Pattern).

### 3. Adaptadores (Adapters)
Cada proveedor tiene su propia clase que normaliza las entradas y salidas:

- **FacturapiAdapter**: 
  - **Tipo**: Cliente Ligero.
  - **Funcionamiento**: Envía los datos y deja que Facturapi gestione los certificados en la nube.
  
- **FiscalApiAdapter**: 
  - **Tipo**: Cliente Pesado (Autónomo).
  - **Funcionamiento**: Lee los archivos `.cer` y `.key` del servidor local, genera la cadena original, sella el XML y lo envía a timbrar. Esto permite facturar incluso si el servicio de custodia de llaves de Facturapi falla.

## Modelo de Datos (Entidad Invoice)

El sistema almacena un registro unificado independientemente del proveedor utilizado:
- `uuid`: Identificador fiscal universal.
- `provider`: Etiqueta ("FACTURAPI" o "FISCALAPI") para trazabilidad.
- `status`: Estado actual (valid, canceled).