import { Sequelize, DataTypes, Model } from "sequelize";

export class Scope extends Model {
  declare id: string;
  declare name: string;
  declare description: string;
}

export function initScope(sequelize: Sequelize) {
  Scope.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: { type: DataTypes.STRING, allowNull: false, unique: true },
    description: { type: DataTypes.STRING, allowNull: true }
  }, {
    sequelize,
    tableName: "scopes",
    timestamps: false,
    underscored: true
  });
}