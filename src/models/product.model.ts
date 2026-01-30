import { Sequelize, DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from "sequelize";

export class Product extends Model<InferAttributes<Product>, InferCreationAttributes<Product>> {
  declare IdProduct: CreationOptional<number>;
  declare IdTenant: number;
  declare Description: string;
  declare SatClaveProdServ: string;
  declare ClaveUnidad: string;
  declare DefaultPrice: number;
  declare TaxProfile: string | null;         // JSON string
  declare ProviderProductRef: string | null; // JSON string
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initProduct(sequelize: Sequelize) {
  Product.init({
    IdProduct: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    IdTenant: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    Description: { type: DataTypes.STRING(255), allowNull: false },
    SatClaveProdServ: { type: DataTypes.STRING(10), allowNull: false },
    ClaveUnidad: { type: DataTypes.STRING(10), allowNull: false },
    DefaultPrice: { type: DataTypes.DECIMAL(14, 2), allowNull: false, defaultValue: 0 },
    TaxProfile: { type: DataTypes.TEXT("long"), allowNull: true },
    ProviderProductRef: { type: DataTypes.TEXT("long"), allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  }, {
    sequelize, tableName: "products", timestamps: true,
    indexes: [{ name: "ix_products_tenant_sat", fields: ["IdTenant", "SatClaveProdServ"] }]
  });
}
