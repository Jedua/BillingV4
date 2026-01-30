import { Model, DataTypes, Sequelize, Optional } from "sequelize";

// Definición de tipos para TypeScript
interface OrganizationAttributes {
  id: string;
  tenantId: string;
  legalName: string;
  taxId: string;      // RFC
  taxSystem: string;  // Régimen Fiscal (ej. 601)
  zipCode: string;
  email?: string;
  phone?: string;
  address?: object;   // JSON con calle, num, etc.
}

type OrganizationCreationAttributes = Optional<OrganizationAttributes, "id">;

export class Organization extends Model<OrganizationAttributes, OrganizationCreationAttributes> implements OrganizationAttributes {
  declare id: string;
  declare tenantId: string;
  declare legalName: string;
  declare taxId: string;
  declare taxSystem: string;
  declare zipCode: string;
  declare email: string;
  declare phone: string;
  declare address: object;
}

export function initOrganization(sequelize: Sequelize) {
  Organization.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'tenant_id' // Mapeo correcto a la BD
    },
    legalName: {
      type: DataTypes.STRING,
      allowNull: false,
      field: 'legal_name'
    },
    taxId: {
      type: DataTypes.STRING(20),
      allowNull: false,
      field: 'tax_id'
    },
    taxSystem: {
      type: DataTypes.STRING,
      allowNull: false,
      field: 'tax_system'
    },
    zipCode: {
      type: DataTypes.STRING(10),
      allowNull: false,
      field: 'zip_code'
    },
    email: { type: DataTypes.STRING, allowNull: true },
    phone: { type: DataTypes.STRING, allowNull: true },
    address: { 
      type: DataTypes.JSON, 
      allowNull: true 
    }
  }, {
    sequelize,
    tableName: "organizations",
    timestamps: true,
    underscored: true
  });
}