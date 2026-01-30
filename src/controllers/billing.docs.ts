/**
 * @swagger
 * tags:
 *   name: Billing
 *   description: Gestión de facturas, cancelaciones y descargas
 */

/**
 * @swagger
 * /billing/invoices:
 *   post:
 *     summary: Crear una nueva factura
 *     tags: [Billing]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - customer
 *               - items
 *             properties:
 *               customer:
 *                 type: object
 *                 description: "Datos completos del cliente para facturación"
 *                 properties:
 *                   name: { type: string }
 *                   rfc: { type: string }
 *                   taxRegime: { type: string }
 *                   email: { type: string }
 *                   cfdiUse: { type: string }
 *                   address:
 *                     type: object
 *                     properties:
 *                       street: { type: string }
 *                       exterior: { type: string }
 *                       interior: { type: string }
 *                       neighborhood: { type: string }
 *                       zip: { type: string }
 *                       city: { type: string }
 *                       municipality: { type: string }
 *                       state: { type: string }
 *                       country: { type: string }
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     quantity: { type: number }
 *                     unitPrice: { type: number }
 *                     description: { type: string }
 *                     unitCode: { type: string }
 *                     productKey: { type: string }
 *                     discount: { type: number }
 *               currency: { type: string }
 *               paymentForm: { type: string }
 *               paymentMethod: { type: string }
 *               cfdiType: { type: string }
 *               series: { type: string }
 *               folio: { type: string }
 *               notes: { type: string }
 *               originPlatform: { type: string }
 *     responses:
 *       201: { description: "Factura creada exitosamente" }
 *       400: { description: "Payload incompleto" }
 *       401: { description: "No autorizado (Falta TenantId)" }
 *       500: { description: "Error del servidor o proveedor" }
 */

/**
 * @swagger
 * /billing/invoices/{id}:
 *   delete:
 *     summary: Cancelar una factura
 *     tags: [Billing]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *         description: UUID de la factura a cancelar
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [motive]
 *             properties:
 *               motive: { type: string, description: "01, 02, 03, 04" }
 *               substitutionUuid: { type: string, description: "Requerido si motivo es 01" }
 *     responses:
 *       200: { description: "Factura cancelada correctamente" }
 *       400: { description: "Faltan datos (ID o motivo)" }
 */

/**
 * @swagger
 * /billing/invoices/{uuid}/file:
 *   get:
 *     summary: Descargar XML o PDF
 *     tags: [Billing]
 *     parameters:
 *       - in: path
 *         name: uuid
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: format
 *         schema: { type: string, enum: [pdf, xml], default: pdf }
 *     responses:
 *       200:
 *         description: Archivo descargado
 *         content:
 *           application/pdf:
 *             schema: { type: string, format: binary }
 *           application/xml:
 *             schema: { type: string }
 *       400: { description: "Formato inválido" }
 */

/**
 * @swagger
 * /billing/invoices/{uuid}/email:
 *   post:
 *     summary: Enviar factura por correo
 *     tags: [Billing]
 *     parameters:
 *       - in: path
 *         name: uuid
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, description: "Correo alternativo (opcional)" }
 *     responses:
 *       200: { description: "Correo enviado" }
 */