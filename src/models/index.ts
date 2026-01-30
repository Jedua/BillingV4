import { Sequelize } from "sequelize";

// Core billing
import { initTenant, Tenant } from "./tenant.model";
import { initOrganization, Organization } from "./organization.model"; // <--- NUEVO
import { initProviderAuth, ProviderAuth } from "./provider_auth.model";
import { initCustomer, Customer } from "./customer.model";
import { initProduct, Product } from "./product.model";
import { initInvoice, Invoice } from "./invoice.model";
import { initInvoiceItem, InvoiceItem } from "./invoice_item.model";
import { initInvoiceEvent, InvoiceEvent } from "./invoice_event.model";
import { initPayment, Payment } from "./payment.model";
import { initWebhookEvent, WebhookEvent } from "./webhook_event.model";

// Auth / RBAC
import { initUser, User } from "./auth/user.model";
import { initTenantUser, TenantUser } from "./auth/tenant_user.model";
import { initRole, Role } from "./auth/role.model";
import { initScope, Scope } from "./auth/scope.model";
import { initRoleScope, RoleScope } from "./auth/role_scope.model";
import { initTenantUserRole, TenantUserRole } from "./auth/tenant_user_role.model";

export function initModels(sequelize: Sequelize) {
  // ===== Init Core =====
  initTenant(sequelize);
  initOrganization(sequelize); // <--- INICIALIZAR
  initProviderAuth(sequelize);
  initCustomer(sequelize);
  initProduct(sequelize);
  initInvoice(sequelize);
  initInvoiceItem(sequelize);
  initInvoiceEvent(sequelize);
  initPayment(sequelize);
  initWebhookEvent(sequelize);

  // ===== Init Auth/RBAC =====
  initUser(sequelize);
  initTenantUser(sequelize);
  initRole(sequelize);
  initScope(sequelize);
  initRoleScope(sequelize);
  initTenantUserRole(sequelize);

  // ======================================================
  // DEFINICIÓN DE ASOCIACIONES (V4 usa snake_case)
  // ======================================================

  // --- Tenant & Config ---
  Tenant.hasMany(ProviderAuth, { foreignKey: "tenant_id" });
  ProviderAuth.belongsTo(Tenant, { foreignKey: "tenant_id" });

  Tenant.hasOne(Organization, { foreignKey: "tenant_id" });
  Organization.belongsTo(Tenant, { foreignKey: "tenant_id" });

  Tenant.hasMany(WebhookEvent, { foreignKey: "tenant_id" });
  WebhookEvent.belongsTo(Tenant, { foreignKey: "tenant_id" });

  // --- Tenant & Data ---
  Tenant.hasMany(Customer, { foreignKey: "tenant_id" });
  Customer.belongsTo(Tenant, { foreignKey: "tenant_id" });

  Tenant.hasMany(Product, { foreignKey: "tenant_id" });
  Product.belongsTo(Tenant, { foreignKey: "tenant_id" });

  Tenant.hasMany(Invoice, { foreignKey: "tenant_id" });
  Invoice.belongsTo(Tenant, { foreignKey: "tenant_id" });

  // --- Facturación ---
  Customer.hasMany(Invoice, { foreignKey: "customer_id" });
  Invoice.belongsTo(Customer, { foreignKey: "customer_id" });

  // Relación Invoice <-> Items
  Invoice.hasMany(InvoiceItem, { foreignKey: "invoice_id", as: "items" }); // 'as' ayuda en los includes
  InvoiceItem.belongsTo(Invoice, { foreignKey: "invoice_id" });

  // Relación Product <-> Items (Opcional, para reportes)
  Product.hasMany(InvoiceItem, { foreignKey: "product_id" });
  InvoiceItem.belongsTo(Product, { foreignKey: "product_id" });

  // Eventos y Pagos
  Invoice.hasMany(InvoiceEvent, { foreignKey: "invoice_id" });
  InvoiceEvent.belongsTo(Invoice, { foreignKey: "invoice_id" });

  Invoice.hasMany(Payment, { foreignKey: "invoice_id" });
  Payment.belongsTo(Invoice, { foreignKey: "invoice_id" });

  // ======================================================
  // ASOCIACIONES AUTH / RBAC (V4)
  // ======================================================
  
  // Usuarios y Tenants (Tabla Pivote: tenant_users)
  User.hasMany(TenantUser, { foreignKey: "user_id" });
  TenantUser.belongsTo(User, { foreignKey: "user_id" });

  Tenant.hasMany(TenantUser, { foreignKey: "tenant_id" });
  TenantUser.belongsTo(Tenant, { foreignKey: "tenant_id" });

  // Roles y Usuarios (Tabla Pivote: tenant_user_roles)
  // Nota: En V4 a veces vinculamos directo User <-> Role, 
  // pero aquí seguimos tu estructura basada en la tabla pivote.
  
  User.hasMany(TenantUserRole, { foreignKey: "user_id" });
  TenantUserRole.belongsTo(User, { foreignKey: "user_id" });

  Tenant.hasMany(TenantUserRole, { foreignKey: "tenant_id" });
  TenantUserRole.belongsTo(Tenant, { foreignKey: "tenant_id" });

  Role.hasMany(TenantUserRole, { foreignKey: "role_id" });
  TenantUserRole.belongsTo(Role, { foreignKey: "role_id" });

  // Roles y Permisos (Tabla Pivote: role_scopes)
  Role.hasMany(RoleScope, { foreignKey: "role_id" });
  RoleScope.belongsTo(Role, { foreignKey: "role_id" });

  Scope.hasMany(RoleScope, { foreignKey: "scope_id" });
  RoleScope.belongsTo(Scope, { foreignKey: "scope_id" });

  return {
    // Core
    Tenant,
    Organization, // <-- Exportar
    ProviderAuth,
    Customer,
    Product,
    Invoice,
    InvoiceItem,
    InvoiceEvent,
    Payment,
    WebhookEvent,
    // Auth
    User,
    TenantUser,
    Role,
    Scope,
    RoleScope,
    TenantUserRole,
  };
}

export {
  // Core
  Tenant,
  Organization, // <-- Exportar
  ProviderAuth,
  Customer,
  Product,
  Invoice,
  InvoiceItem,
  InvoiceEvent,
  Payment,
  WebhookEvent,
  // Auth
  User,
  TenantUser,
  Role,
  Scope,
  RoleScope,
  TenantUserRole,
};