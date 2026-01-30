import { Sequelize, DataTypes, Model, InferAttributes, InferCreationAttributes, CreationOptional } from "sequelize";

export class WebhookEvent extends Model<InferAttributes<WebhookEvent>, InferCreationAttributes<WebhookEvent>> {
  declare IdWebhookEvent: CreationOptional<number>;
  declare IdTenant: number;
  declare Provider: "FACTURAPI" | "FISCALAPI";
  declare EventId: string;
  declare Payload: string; // JSON
  declare Processed: boolean;
  declare Reason: string | null;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

export function initWebhookEvent(sequelize: Sequelize) {
  WebhookEvent.init({
    IdWebhookEvent: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    IdTenant: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
    Provider: { type: DataTypes.ENUM("FACTURAPI","FISCALAPI"), allowNull: false },
    EventId: { type: DataTypes.STRING(128), allowNull: false },
    Payload: { type: DataTypes.TEXT("long"), allowNull: false },
    Processed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    Reason: { type: DataTypes.STRING(255), allowNull: true },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  }, {
    sequelize, tableName: "webhook_events", timestamps: true,
    indexes: [{ name: "uq_webhook_event", unique: true, fields: ["IdTenant", "Provider", "EventId"] }]
  });
}
