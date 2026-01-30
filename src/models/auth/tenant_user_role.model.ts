import { Model, DataTypes, Sequelize } from "sequelize";

export class TenantUserRole extends Model {
  declare tenantId: string;
  declare userId: string;
  declare roleId: string;
}

export function initTenantUserRole(sequelize: Sequelize) {
  TenantUserRole.init({
    tenantId: {
      type: DataTypes.UUID,
      field: 'tenant_id',
      primaryKey: true
    },
    userId: {
      type: DataTypes.UUID,
      field: 'user_id',
      primaryKey: true
    },
    roleId: {
      type: DataTypes.UUID,
      field: 'role_id',
      primaryKey: true
    }
  }, {
    sequelize,
    tableName: "tenant_user_roles",
    timestamps: false,
    underscored: true
  });
}