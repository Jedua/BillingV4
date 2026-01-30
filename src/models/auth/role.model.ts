import { Model, DataTypes, Sequelize, Optional } from "sequelize";

interface RoleAttributes {
  id: string;
  name: string;
  description?: string;
}
type RoleCreationAttributes = Optional<RoleAttributes, "id">;

export class Role extends Model<RoleAttributes, RoleCreationAttributes> implements RoleAttributes {
  declare id: string;
  declare name: string;
  declare description: string;
}

export function initRole(sequelize: Sequelize) {
  Role.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    description: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    sequelize,
    tableName: "roles",
    timestamps: false,
    underscored: true
  });
}