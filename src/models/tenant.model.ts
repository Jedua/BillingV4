import { Sequelize, DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from "sequelize";

export class Tenant extends Model<InferAttributes<Tenant>, InferCreationAttributes<Tenant>> {
  declare IdTenant: CreationOptional<number>;
  declare Name: string;
  declare Enable: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initTenant(sequelize: Sequelize) {
  Tenant.init({
    IdTenant: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    Name: { type: DataTypes.STRING(120), allowNull: false },
    Enable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  }, {
    sequelize, tableName: "tenants", timestamps: true,
    indexes: [{ name: "ix_tenants_name", fields: ["Name"] }]
  });
}
