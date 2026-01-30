import { Sequelize, DataTypes, Model } from "sequelize";

export class RoleScope extends Model {
  declare roleId: string;
  declare scopeId: string;
}

export function initRoleScope(sequelize: Sequelize) {
  RoleScope.init({
    roleId: {
      type: DataTypes.UUID,
      field: 'role_id', // Mapeo a columna snake_case V4
      primaryKey: true
    },
    scopeId: {
      type: DataTypes.UUID,
      field: 'scope_id', // Mapeo a columna snake_case V4
      primaryKey: true
    },
  }, {
    sequelize,
    tableName: "role_scopes",
    timestamps: false, // Esta tabla pivote no suele llevar timestamps
    underscored: true
  });
}