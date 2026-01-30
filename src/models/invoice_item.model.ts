import { DataTypes, Model, Sequelize, Optional } from "sequelize";

// Interfaz de atributos (Tipado estricto)
interface InvoiceItemAttributes {
  id: string;
  invoiceId: string;
  productId?: string | null;
  
  quantity: number;
  description: string;
  productKey: string; // Clave SAT Producto (ej. 84111506)
  unitKey: string;
  
  unitPrice: number;
  discount: number;
  total: number;      // V4: Total de línea (quantity * unitPrice - discount)
  
  taxes: object | null;
}

// Atributos opcionales al crear (ID se genera solo)
type InvoiceItemCreationAttributes = Optional<InvoiceItemAttributes, "id" | "productId" | "discount" | "taxes">;

export class InvoiceItem extends Model<InvoiceItemAttributes, InvoiceItemCreationAttributes> implements InvoiceItemAttributes {
  declare id: string;
  declare invoiceId: string;
  declare productId: string | null;
  
  declare quantity: number;
  declare description: string;
  declare productKey: string;
  declare unitKey: string;
  
  declare unitPrice: number;
  declare discount: number;
  declare total: number;
  
  declare taxes: object | null;
}

export function initInvoiceItem(sequelize: Sequelize) {
  InvoiceItem.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    invoiceId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'invoice_id'
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: true,
      field: 'product_id'
    },
    quantity: {
      type: DataTypes.DECIMAL(12, 6),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    productKey: {
      type: DataTypes.STRING(20),
      allowNull: false,
      field: 'product_key'
    },
    unitKey: {
      type: DataTypes.STRING(20),
      allowNull: false,
      field: 'unit_key'
    },
    unitPrice: {
      type: DataTypes.DECIMAL(16, 6), 
      allowNull: false,
      field: 'unit_price'
    },
    discount: {
      type: DataTypes.DECIMAL(16, 2),
      allowNull: false,
      defaultValue: 0
    },
    total: {
      type: DataTypes.DECIMAL(16, 2),
      allowNull: false,
      defaultValue: 0
    },
    taxes: {
      type: DataTypes.JSON,
      allowNull: true
    }
  }, {
    sequelize,
    tableName: "invoice_items",
    timestamps: false,
    underscored: true,
    indexes: [
      { 
        name: "fk_items_invoice", 
        fields: ["invoice_id"] 
      }
    ]
  });
}