import { Model, DataTypes, Sequelize, Optional } from "sequelize";

interface CustomerAttributes {
  id: string;
  tenantId: string; // Estandarizado V4
  legalName: string;
  taxId: string; // RFC
  taxSystem: string;
  zipCode: string;
  email: string;
  address?: object; // JSON
}

type CustomerCreationAttributes = Optional<CustomerAttributes, "id">;

export class Customer extends Model<CustomerAttributes, CustomerCreationAttributes> implements CustomerAttributes {
  declare id: string;
  declare tenantId: string;
  declare legalName: string;
  declare taxId: string;
  declare taxSystem: string;
  declare zipCode: string;
  declare email: string;
  declare address: object;
}

export function initCustomer(sequelize: Sequelize) {
  Customer.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    // CORRECCIÓN: Usamos tenant_id para alinearnos con index.ts
    tenantId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'tenant_id' 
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
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { isEmail: true }
    },
    address: {
      type: DataTypes.JSON,
      allowNull: true
    }
  }, {
    sequelize,
    tableName: "customers",
    timestamps: true,
    underscored: true
  });
}