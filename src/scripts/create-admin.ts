import { Sequelize } from "sequelize";
import * as bcrypt from "bcryptjs"; 
import { v4 as uuidv4 } from "uuid";
import dotenv from "dotenv";

dotenv.config();

const dbName = process.env.DB_NAME || "billing_v4";
const dbUser = process.env.DB_USER || "root";
const dbPassword = process.env.DB_PASSWORD || "";
const dbHost = process.env.DB_HOST || "127.0.0.1";

const sequelize = new Sequelize(dbName, dbUser, dbPassword, {
  host: dbHost,
  dialect: "mysql",
  logging: false,
  port: Number(process.env.DB_PORT) || 3306
});

async function seed() {
  try {
    await sequelize.authenticate();
    console.log("✅ Conexión establecida.");

    const transaction = await sequelize.transaction();

    try {
      const tenantId = uuidv4();
      await sequelize.query(
        `INSERT INTO tenants (id, name, created_at, updated_at) VALUES (?, ?, NOW(), NOW())`,
        { replacements: [tenantId, "VIRWO DEMO V4"], transaction }
      );
      const userId = uuidv4();
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash("admin123", salt);

      await sequelize.query(
        `INSERT INTO users (id, email, password, name, created_at, updated_at) VALUES (?, ?, ?, ?, NOW(), NOW())`,
        { replacements: [userId, "admin@virwo.com", hashedPassword, "Admin Virwo"], transaction }
      );
      console.log("✅ Usuario creado: admin@virwo.com");

      const roleId = uuidv4();
      await sequelize.query(
        `INSERT IGNORE INTO roles (id, name, description) VALUES (?, 'admin', 'Super Administrador')`,
        { replacements: [roleId], transaction }
      );
      
      const [roles]: any = await sequelize.query(`SELECT id FROM roles WHERE name = 'admin'`, { transaction });
      const finalRoleId = roles[0].id;

      const scopes = [
        "billing:write",
        "billing:read",
        "billing:delete",
        "products:write", 
        "products:read"
      ];

      for (const scopeName of scopes) {
        const scopeId = uuidv4();
        await sequelize.query(
          `INSERT IGNORE INTO scopes (id, name, description) VALUES (?, ?, ?)`,
          { replacements: [scopeId, scopeName, `Permiso para ${scopeName}`], transaction }
        );

        const [scopeRow]: any = await sequelize.query(`SELECT id FROM scopes WHERE name = ?`, { 
          replacements: [scopeName], 
          transaction 
        });
        
        if (scopeRow[0]) {
          await sequelize.query(
            `INSERT IGNORE INTO role_scopes (role_id, scope_id) VALUES (?, ?)`,
            { replacements: [finalRoleId, scopeRow[0].id], transaction }
          );
        }
      }

      await sequelize.query(
        `INSERT INTO tenant_users (tenant_id, user_id, created_at) VALUES (?, ?, NOW())`,
        { replacements: [tenantId, userId], transaction }
      );

      await sequelize.query(
        `INSERT INTO tenant_user_roles (tenant_id, user_id, role_id) VALUES (?, ?, ?)`,
        { replacements: [tenantId, userId, finalRoleId], transaction }
      );

      await transaction.commit();
      console.log("\n SEMILLA COMPLETADA EXITOSAMENTE");
      console.log("---------------------------------------");
      console.log(`x-organization-id: ${tenantId}`);
      console.log(`User: admin@virwo.com`);
      console.log(`Pass: admin123`);
      console.log("---------------------------------------");

    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error: any) {
    console.error("Error ejecutando seed:", error.original ? error.original.message : error.message);
  } finally {
    await sequelize.close();
  }
}

seed();