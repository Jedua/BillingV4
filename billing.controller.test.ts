/// <reference types="jest" />
import { Request, Response } from 'express';
import { createInvoice, cancelInvoice, downloadInvoiceFile, sendEmail } from './src/controllers/billing.controller';
import { BillingService } from './src/services/billing/BillingService';

// 1. Definimos los mocks explícitamente para tener control total sobre ellos
const mockCreateInvoice = jest.fn();
const mockCancelInvoice = jest.fn();
const mockDownloadInvoice = jest.fn();
const mockSendInvoiceEmail = jest.fn();

// 2. Mockeamos el módulo devolviendo una implementación que usa nuestras funciones
jest.mock('./src/services/billing/BillingService', () => {
  return {
    BillingService: jest.fn().mockImplementation(() => {
      return {
        createInvoice: (...args: any[]) => mockCreateInvoice(...args),
        cancelInvoice: (...args: any[]) => mockCancelInvoice(...args),
        downloadInvoice: (...args: any[]) => mockDownloadInvoice(...args),
        sendInvoiceEmail: (...args: any[]) => mockSendInvoiceEmail(...args),
      };
    }),
  };
});

describe('BillingController', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let statusMock: jest.Mock;
  let jsonMock: jest.Mock;
  let setHeaderMock: jest.Mock;
  let consoleSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    // Configuración de Mocks de Express
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    setHeaderMock = jest.fn();

    req = {
      body: {},
      params: {},
      query: {},
    } as any;

    res = {
      status: statusMock,
      json: jsonMock,
      setHeader: setHeaderMock,
    } as any;
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  describe('createInvoice', () => {
    it('debe retornar 401 si el usuario no tiene tenantId en el token', async () => {
      (req as any).user = {}; // Usuario sin tenantId
      
      await createInvoice(req as Request, res as Response);

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        message: "No autorizado"
      }));
    });

    it('debe retornar 400 si el payload está incompleto (sin items)', async () => {
      (req as any).user = { tenantId: 'tenant-123' };
      req.body = { customer: { id: 'cust-1' }, items: [] }; // Items vacíos

      await createInvoice(req as Request, res as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        message: "Payload incompleto"
      }));
    });

    it('debe retornar 201 y la factura creada si todo es correcto', async () => {
      (req as any).user = { tenantId: 'tenant-123' };
      req.body = { 
        customer: { id: 'cust-1' }, 
        items: [{ product: 'prod-1', quantity: 1, unitPrice: 100 }] 
      };

      const mockInvoice = { id: 'inv-uuid-1', total: 116, status: 'valid' };
      mockCreateInvoice.mockResolvedValue(mockInvoice);

      await createInvoice(req as Request, res as Response);

      expect(mockCreateInvoice).toHaveBeenCalledWith('tenant-123', req.body);
      expect(statusMock).toHaveBeenCalledWith(201);
      expect(jsonMock).toHaveBeenCalledWith(mockInvoice);
    });

    it('debe manejar errores del servicio (ej. 500)', async () => {
      (req as any).user = { tenantId: 'tenant-123' };
      req.body = { customer: { id: 'c' }, items: [{}] };

      const error = new Error('Error de conexión con Facturapi');
      (error as any).statusCode = 502;
      mockCreateInvoice.mockRejectedValue(error);

      await createInvoice(req as Request, res as Response);

      expect(statusMock).toHaveBeenCalledWith(502);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        message: "Error de conexión con Facturapi"
      }));
    });
  });

  describe('cancelInvoice', () => {
    it('debe retornar 400 si falta el ID de la factura', async () => {
      req.params = {}; // Sin ID
      req.body = { motive: '02' };

      await cancelInvoice(req as Request, res as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        message: "Falta el ID de la factura."
      }));
    });

    it('debe retornar 400 si falta el motivo de cancelación', async () => {
      req.params = { id: 'inv-123' };
      req.body = {}; // Sin motive

      await cancelInvoice(req as Request, res as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        message: expect.stringContaining("El motivo de cancelación es requerido")
      }));
    });

    it('debe retornar 200 al cancelar correctamente', async () => {
      req.params = { id: 'inv-123' };
      req.body = { motive: '02' };

      mockCancelInvoice.mockResolvedValue({ status: 'canceled', uuid: 'sat-uuid' });

      await cancelInvoice(req as Request, res as Response);

      expect(mockCancelInvoice).toHaveBeenCalledWith('inv-123', '02', undefined);
      expect(statusMock).toHaveBeenCalledWith(200);
    });
  });

  describe('downloadInvoiceFile', () => {
    it('debe retornar 400 si el formato es inválido', async () => {
      req.params = { uuid: 'uuid-123' };
      req.query = { format: 'jpg' }; // Formato no soportado

      await downloadInvoiceFile(req as Request, res as Response);

      expect(statusMock).toHaveBeenCalledWith(400);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({
        message: expect.stringContaining("Formato inválido")
      }));
    });

    it('debe configurar headers y pipear el stream si es PDF', async () => {
      req.params = { uuid: 'uuid-123' };
      req.query = { format: 'pdf' };

      const mockStream = { pipe: jest.fn() };
      mockDownloadInvoice.mockResolvedValue(mockStream);

      await downloadInvoiceFile(req as Request, res as Response);

      expect(mockDownloadInvoice).toHaveBeenCalledWith('uuid-123', 'pdf', expect.anything());
      expect(setHeaderMock).toHaveBeenCalledWith('Content-Type', 'application/pdf');
      expect(mockStream.pipe).toHaveBeenCalledWith(res);
    });
  });
});