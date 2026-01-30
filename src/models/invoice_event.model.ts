import { Sequelize, DataTypes, Model, Optional } from "sequelize";

// Definimos la estructura de los datos (Interface)
interface InvoiceEventAttributes {
  id: string;
  invoiceId: string;
  type: string; // "created", "stamped", "error", "canceled", "email_sent"
  description: string | null;
  metadata: object | null;
  createdAt?: Date;
}

type InvoiceEventCreationAttributes = Optional<InvoiceEventAttributes, "id" | "createdAt">;

export class InvoiceEvent extends Model<InvoiceEventAttributes, InvoiceEventCreationAttributes> implements InvoiceEventAttributes {
  declare id: string;
  declare invoiceId: string;
  declare type: string;
  declare description: string | null;
  declare metadata: object | null;
  declare createdAt: Date;
}

export function initInvoiceEvent(sequelize: Sequelize) {
  InvoiceEvent.init({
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
    type: {
      // Usamos STRING para tener flexibilidad, pero mantenemos los valores estándar
      type: DataTypes.STRING(50), 
      allowNull: false,
      comment: "created, issued, error, canceled, email_sent"
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true
    },
    createdAt: {
      type: DataTypes.DATE,
      field: 'created_at'
    }
  }, {
    sequelize,
    tableName: "invoice_events",
    timestamps: true,
    updatedAt: false,
    underscored: true,
    indexes: [
      { 
        name: "idx_events_invoice_created", 
        fields: ["invoice_id", "created_at"] 
      }
    ]
  });
}