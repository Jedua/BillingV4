import { Sequelize, DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from "sequelize";

export class ProviderAuth extends Model<InferAttributes<ProviderAuth>, InferCreationAttributes<ProviderAuth>> {
  declare IdProviderAuth: CreationOptional<number>;
  declare IdTenant: number;
  declare Provider: "FACTURAPI" | "FISCALAPI";
  declare ApiKey: string;
  declare BaseUrl: string | null;
  declare IsPrimary: boolean;
  declare Enable: boolean;
  declare Meta: string | null; // JSON string
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initProviderAuth(sequelize: Sequelize) {
  ProviderAuth.init({
    IdProviderAuth: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    IdTenant: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    Provider: { type: DataTypes.ENUM("FACTURAPI", "FISCALAPI"), allowNull: false },
    ApiKey: { type: DataTypes.TEXT, allowNull: false },
    BaseUrl: { type: DataTypes.STRING(255), allowNull: true },
    IsPrimary: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    Enable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    Meta: { type: DataTypes.TEXT("long"), allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  }, {
    sequelize, tableName: "provider_auth", timestamps: true,
    indexes: [
      { name: "ix_provider_auth_tenant_provider", fields: ["IdTenant", "Provider"] },
      { name: "ix_provider_auth_tenant_primary", fields: ["IdTenant", "IsPrimary"] },
    ]
  });
}
