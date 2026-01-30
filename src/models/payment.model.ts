import { Sequelize, DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from "sequelize";

export class Payment extends Model<InferAttributes<Payment>, InferCreationAttributes<Payment>> {
  declare IdPayment: CreationOptional<number>;
  declare IdInvoice: number;
  declare Amount: number;
  declare Date: Date;
  declare Method: string;
  declare ProviderPaymentId: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initPayment(sequelize: Sequelize) {
  Payment.init({
    IdPayment: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    IdInvoice: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    Amount: { type: DataTypes.DECIMAL(14,2), allowNull: false },
    Date: { type: DataTypes.DATE, allowNull: false },
    Method: { type: DataTypes.STRING(5), allowNull: false },
    ProviderPaymentId: { type: DataTypes.STRING(128), allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  }, {
    sequelize, tableName: "payments", timestamps: true,
    indexes: [{ name: "ix_payments_invoice", fields: ["IdInvoice"] }]
  });
}
