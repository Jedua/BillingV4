import { Request, Response } from "express";
import { BillingService } from "../services/billing/BillingService";
import { BillingPayload } from "../services/billing/providers/BillingProvider";

// Instanciamos el servicio (Singleton)
const billingService = new BillingService();

/**
 * CREAR FACTURA (V4)
 * POST /api/billing/invoices
 * * Orquesta la creación de facturas:
 * 1. Valida el Tenant desde el Token.
 * 2. Llama al BillingService.
 * 3. Aplica lógica de Fallback (Facturapi -> FiscalApi) automáticamente.
 */
export async function createInvoice(req: Request, res: Response) {
  try {
    const payload = req.body as BillingPayload;
    
    // 1. Obtener el usuario autenticado desde el Token (inyectado por authJwt)
    // El middleware 'authJwt' decodifica el token y lo pone en req.user
    const user = (req as any).user; 

    // Validación de seguridad estricta: El usuario DEBE tener un tenantId en su token
    if (!user || !user.tenantId) {
      return res.status(401).json({ 
        message: "No autorizado", 
        detail: "El token no contiene una organización válida (tenantId)." 
      });
    }

    const organizationId = user.tenantId;

    // 2. Validaciones básicas de entrada del payload
    if (!payload || !payload.customer || !payload.items || payload.items.length === 0) {
      return res.status(400).json({
        message: "Payload incompleto",
        detail: "Se requiere 'customer' y al menos un 'item' para facturar."
      });
    }

    // 3. Llamar al Servicio V4 (Orquestador)
    const newInvoice = await billingService.createInvoice(organizationId, payload);

    return res.status(201).json(newInvoice);

  } catch (err: any) {
    console.error("[INVOICE CONTROLLER ERROR]", err);
    
    // Manejo de errores estructurado
    const status = err.statusCode || 500;
    const message = err.message || "Error interno al generar la factura";
    
    res.status(status).json({
      message,
      detail: err.details || err.providerResponse || "Revise los logs del servidor para más detalles."
    });
  }
}

/**
 * CANCELAR FACTURA (V4 - UNIFICADO)
 * DELETE /api/billing/invoices/:id
 * * Recibe el UUID local de la factura.
 * El servicio busca qué proveedor se usó (Facturapi o FiscalApi) y ejecuta la cancelación correcta.
 */
export async function cancelInvoice(req: Request, res: Response) {
  try {
    const { id } = req.params; // UUID Local de la factura
    const { motive, substitutionUuid } = req.body; 

    // Validaciones
    if (!id) {
      return res.status(400).json({ message: "Falta el ID de la factura." });
    }
    if (!motive) {
      return res.status(400).json({ 
        message: "El motivo de cancelación es requerido (ej. '02').",
        options: ["01: Comprobante emitido con errores", "02: Comprobante emitido con errores sin relación", "03: No se llevó a cabo la operación", "04: Operación nominativa"]
      });
    }

    // Llamada al servicio inteligente
    const result = await billingService.cancelInvoice(id, motive, substitutionUuid);

    return res.status(200).json(result);

  } catch (err: any) {
    console.error("[CANCEL ERROR]", err);
    const status = err.statusCode || 500;
    
    res.status(status).json({ 
      message: "Error al cancelar la factura", 
      detail: err.message || "Error desconocido"
    });
  }
}


export const downloadInvoiceFile = async (req: Request, res: Response) => {
  try {
    const { uuid } = req.params;
    const { format } = req.query; // ?format=pdf o ?format=xml
    
    // Validación básica
    if (format !== 'pdf' && format !== 'xml') {
      return res.status(400).json({ message: "Formato inválido. Use 'pdf' o 'xml'" });
    }

    // Obtenemos el stream del servicio
    const stream = await billingService.downloadInvoice(uuid, format, "TENANT_ID_DUMMY"); // TODO: Pasar tenant real del Auth

    // Configurar headers de respuesta
    res.setHeader('Content-Type', format === 'pdf' ? 'application/pdf' : 'application/xml');
    res.setHeader('Content-Disposition', `attachment; filename="factura-${uuid}.${format}"`);

    // 🔥 LA MAGIA: Conectamos el chorro de datos del proveedor directo al cliente
    stream.pipe(res);

  } catch (error: any) {
    console.error("Error descargando factura:", error);
    res.status(404).json({ message: error.message });
  }
};


export const sendEmail = async (req: Request, res: Response) => {
  try {
    const { uuid } = req.params;
    const { email } = req.body; // para enviar a un correo diferente al del cliente

    const result = await billingService.sendInvoiceEmail(uuid, email);

    res.status(200).json(result);
  } catch (error: any) {
    console.error("Error enviando correo:", error);
    res.status(500).json({ message: error.message });
  }
};
// =========================================================================
//  Endpoints Legacy / Auxiliares
//  (Estos se pueden descomentar y adaptar si necesitas listar productos o archivos)
// =========================================================================

/*
export async function listFiscalProducts(req: Request, res: Response) {
  // Implementar en BillingService V4 si es necesario
  res.status(501).json({ message: "Endpoint en migración a V4" });
}

export async function createFiscalProduct(req: Request, res: Response) {
  res.status(501).json({ message: "Endpoint en migración a V4" });
}
*/