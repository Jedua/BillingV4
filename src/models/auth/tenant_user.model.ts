import { Model, DataTypes, Sequelize } from "sequelize";

export class TenantUser extends Model {
  declare tenantId: string;
  declare userId: string;
}

export function initTenantUser(sequelize: Sequelize) {
  TenantUser.init({
    tenantId: {
      type: DataTypes.UUID,
      field: 'tenant_id', // Mapeo explícito a snake_case
      primaryKey: true
    },
    userId: {
      type: DataTypes.UUID,
      field: 'user_id', // Mapeo explícito
      primaryKey: true
    }
  }, {
    sequelize,
    tableName: "tenant_users",
    timestamps: true,
    updatedAt: false, // V4: Esta tabla de relación a veces solo lleva created_at
    underscored: true
  });
}