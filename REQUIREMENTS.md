# Especificación de Requerimientos - Billing V4

## 1. Requerimientos Funcionales

### RF-01: Emisión de Facturas (Timbrado)
- El sistema debe permitir generar una factura CFDI 4.0 a partir de un JSON estándar.
- El sistema debe calcular automáticamente los impuestos (IVA 16%) desglosando el precio total proporcionado.
- **Criterio de Aceptación**: La API debe devolver un UUID válido y el estado HTTP 201.

### RF-02: Alta Disponibilidad (Fallback)
- En caso de que el proveedor principal (Facturapi) no responda en 5 segundos o devuelva un error 5xx, el sistema debe intentar automáticamente con el proveedor secundario (FiscalAPI).
- El cambio debe ser transparente para el usuario final.

### RF-03: Cancelación de Facturas
- El usuario debe poder cancelar una factura proporcionando el UUID y el motivo de cancelación (Catálogo SAT).
- El sistema debe identificar con qué proveedor se emitió la factura y ejecutar la cancelación en la plataforma correcta.

### RF-04: Descarga de Archivos
- El sistema debe permitir la descarga de los archivos XML y PDF de la factura mediante un endpoint dedicado.

### RF-05: Envío por Correo Electrónico
- El sistema debe ser capaz de enviar los archivos XML y PDF al correo del cliente.
- Debe permitir especificar un correo alternativo en la petición.

---

## 2. Requerimientos No Funcionales

### RNF-01: Seguridad
- Todos los endpoints de escritura (POST, DELETE) deben estar protegidos mediante **JWT (JSON Web Tokens)**.
- El sistema debe validar que el usuario pertenezca a un `tenantId` válido.

### RNF-02: Rendimiento
- El tiempo de respuesta para una factura exitosa no debe exceder los **8 segundos** (incluyendo el posible reintento de fallback).

### RNF-03: Compatibilidad
- El sistema debe generar comprobantes compatibles con la versión **CFDI 4.0** del SAT.

---

## 3. Stack Tecnológico

| Componente | Tecnología | Versión |
| :--- | :--- | :--- |
| **Lenguaje** | TypeScript | 5.x |
| **Runtime** | Node.js | 20+ |
| **Framework Web** | Express | 5.x |
| **Base de Datos** | MariaDB | 10.x |
| **ORM** | Sequelize | 6.x |
| **Testing** | Jest | 29.x |
| **Documentación** | Swagger / OpenAPI | 3.0 |