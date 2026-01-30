import { DataTypes, Model, Sequelize, Optional } from "sequelize";

// 1. Definimos la interfaz con TODOS los campos de la tabla
interface InvoiceAttributes {
  id: string;
  tenantId: string;
  organizationId: string;
  customerId: string;
  type: "I" | "E" | "P" | "N" | "T";
  status: "draft" | "valid" | "canceled" | "error" | "pending_fallback";
  uuid?: string | null;
  series?: string | null;
  folio?: string | null;
  date: Date;
  subtotal: number;
  total: number;
  currency: "MXN" | "USD";
  exchangeRate?: number; // 👈 Nuevo campo
  providerUsed: "FACTURAPI" | "FISCALAPI";
  providerTransactionId?: string | null;
  rawResponse?: object | null;
  pdfUrl?: string | null;
  xmlUrl?: string | null;
  paymentForm?: string | null;
  paymentMethod?: string | null;
  use?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

// 2. Definimos qué campos son OPCIONALES al crear el registro
// Nota: tenantId NO está aquí porque es obligatorio pasarlo al crear.
type InvoiceCreationAttributes = Optional<InvoiceAttributes, "id" | "status" | "date" | "subtotal" | "total" | "currency" | "providerUsed" | "exchangeRate">;

export class Invoice extends Model<InvoiceAttributes, InvoiceCreationAttributes> implements InvoiceAttributes {
  declare id: string;
  
  // Claves Foráneas
  public tenantId!: string; // 👈 Declaración pública
  declare organizationId: string;
  declare customerId: string;
  
  // Datos Generales
  declare type: "I" | "E" | "P" | "N" | "T";
  declare status: "draft" | "valid" | "canceled" | "error" | "pending_fallback";
  declare uuid: string | null;
  declare series: string | null;
  declare folio: string | null;
  declare date: Date;
  
  // Financieros
  declare subtotal: number;
  declare total: number;
  declare currency: "MXN" | "USD";
  declare exchangeRate: number; // 👈 Declaración pública
  
  // Fallback & Provider
  declare providerUsed: "FACTURAPI" | "FISCALAPI";
  declare providerTransactionId: string | null;
  declare rawResponse: object | null;
  
  // Archivos
  declare pdfUrl: string | null;
  declare xmlUrl: string | null;
  
  // Datos SAT
  declare paymentForm: string | null;
  declare paymentMethod: string | null;
  declare use: string | null;

  // Timestamps
  declare createdAt: Date;
  declare updatedAt: Date;
}

export function initInvoice(sequelize: Sequelize) {
  Invoice.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    // 👇 Configuración de la columna tenant_id en SQL
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'tenant_id' 
    },
    organizationId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'organization_id'
    },
    customerId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'customer_id'
    },
    type: {
      type: DataTypes.ENUM("I", "E", "P", "N", "T"),
      allowNull: false,
      defaultValue: "I",
      comment: "Ingreso, Egreso, Pago, Nomina, Traslado"
    },
    status: {
      type: DataTypes.ENUM("draft", "valid", "canceled", "error", "pending_fallback"),
      allowNull: false,
      defaultValue: "draft"
    },
    uuid: {
      type: DataTypes.STRING(36),
      allowNull: true,
      comment: 'Folio Fiscal del SAT'
    },
    series: { type: DataTypes.STRING(20), allowNull: true },
    folio: { type: DataTypes.STRING(20), allowNull: true },
    date: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    subtotal: {
      type: DataTypes.DECIMAL(16, 2),
      allowNull: false,
      defaultValue: 0
    },
    total: {
      type: DataTypes.DECIMAL(16, 2),
      allowNull: false,
      defaultValue: 0
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: "MXN"
    },
    // 👇 Configuración de exchange_rate
    exchangeRate: {
      type: DataTypes.DECIMAL(10, 4),
      field: 'exchange_rate',
      defaultValue: 1
    },
    providerUsed: {
      type: DataTypes.STRING(20),
      allowNull: false, // Usualmente no debe ser nulo en producción
      defaultValue: "FACTURAPI",
      field: 'provider_used'
    },
    providerTransactionId: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: 'provider_transaction_id'
    },
    rawResponse: {
      type: DataTypes.JSON,
      allowNull: true,
      field: 'raw_response'
    },
    pdfUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'pdf_url' },
    xmlUrl: { type: DataTypes.STRING(500), allowNull: true, field: 'xml_url' },
    
    paymentForm: { type: DataTypes.STRING(2), allowNull: true, field: 'payment_form' },
    paymentMethod: { type: DataTypes.STRING(3), allowNull: true, field: 'payment_method' },
    use: { type: DataTypes.STRING(4), allowNull: true },
    
  }, {
    sequelize,
    tableName: "invoices",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        name: "unique_invoice_folio",
        unique: true,
        fields: ["organization_id", "series", "folio"]
      },
      {
        name: "idx_invoices_org_date",
        fields: ["organization_id", { name: "created_at", order: "DESC" }]
      },
      {
        name: "idx_invoices_status_pending",
        fields: ["status"],
        where: { status: "pending_fallback" }
      },
      {
        name: "idx_invoices_tenant", // Índice útil para busquedas por tenant
        fields: ["tenant_id"]
      }
    ]
  });
}