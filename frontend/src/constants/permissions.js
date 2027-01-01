
import {
    ROLES,
    isValidRole
} from './roles.js';

/**
 * Permissions de QuincaPro.
 */
export const PERMISSIONS = Object.freeze({
    // Tableau de bord
    DASHBOARD_VIEW: 'dashboard.view',
    DASHBOARD_VIEW_OWN: 'dashboard.view_own',

    // Utilisateurs
    USERS_VIEW: 'users.view',
    USERS_CREATE: 'users.create',
    USERS_UPDATE: 'users.update',
    USERS_CHANGE_STATUS: 'users.change_status',
    USERS_RESET_PASSWORD: 'users.reset_password',
    USERS_REVOKE_SESSIONS: 'users.revoke_sessions',
    USERS_DELETE: 'users.delete',

    // Catégories
    CATEGORIES_VIEW: 'categories.view',
    CATEGORIES_MANAGE: 'categories.manage',

    // Unités
    UNITS_VIEW: 'units.view',
    UNITS_MANAGE: 'units.manage',

    // Produits
    PRODUCTS_VIEW: 'products.view',
    PRODUCTS_CREATE: 'products.create',
    PRODUCTS_UPDATE: 'products.update',
    PRODUCTS_DELETE: 'products.delete',

    // Fournisseurs
    SUPPLIERS_VIEW: 'suppliers.view',
    SUPPLIERS_MANAGE: 'suppliers.manage',

    // Approvisionnements
    SUPPLIES_VIEW: 'supplies.view',
    SUPPLIES_MANAGE: 'supplies.manage',

    // Stocks
    STOCKS_VIEW: 'stocks.view',
    STOCKS_MANAGE: 'stocks.manage',

    // Inventaires
    INVENTORIES_VIEW: 'inventories.view',
    INVENTORIES_MANAGE: 'inventories.manage',

    // Pertes
    LOSSES_VIEW: 'losses.view',
    LOSSES_MANAGE: 'losses.manage',

    // Clients
    CUSTOMERS_VIEW: 'customers.view',
    CUSTOMERS_CREATE: 'customers.create',
    CUSTOMERS_UPDATE: 'customers.update',
    CUSTOMERS_DELETE: 'customers.delete',

    // Ventes
    SALES_VIEW: 'sales.view',
    SALES_VIEW_OWN: 'sales.view_own',
    SALES_CREATE: 'sales.create',
    SALES_CANCEL: 'sales.cancel',

    // Finances
    FINANCES_VIEW: 'finances.view',

    // Rapports
    REPORTS_VIEW: 'reports.view',
    REPORTS_EXPORT: 'reports.export',

    // Synchronisation
    SYNC_VIEW: 'sync.view',
    SYNC_MANAGE: 'sync.manage',

    // Sauvegardes
    BACKUPS_VIEW: 'backups.view',
    BACKUPS_CREATE: 'backups.create',
    BACKUPS_RESTORE: 'backups.restore',

    // Paramètres
    SETTINGS_VIEW: 'settings.view',
    SETTINGS_UPDATE: 'settings.update',

    // Mises à jour
    UPDATES_MANAGE: 'updates.manage'
});

/**
 * Toutes les permissions disponibles.
 */
export const VALID_PERMISSIONS = Object.freeze(
    Object.values(PERMISSIONS)
);

/**
 * Permissions attribuées aux rôles.
 */
export const ROLE_PERMISSIONS = Object.freeze({
    [ROLES.ADMIN]: VALID_PERMISSIONS,

    [ROLES.CASHIER]: Object.freeze([
        PERMISSIONS.DASHBOARD_VIEW_OWN,

        PERMISSIONS.PRODUCTS_VIEW,
        PERMISSIONS.CATEGORIES_VIEW,
        PERMISSIONS.UNITS_VIEW,

        PERMISSIONS.CUSTOMERS_VIEW,
        PERMISSIONS.CUSTOMERS_CREATE,
        PERMISSIONS.CUSTOMERS_UPDATE,

        PERMISSIONS.SALES_VIEW_OWN,
        PERMISSIONS.SALES_CREATE
    ])
});

/**
 * Vérifier une permission.
 */
export function isValidPermission(permission) {
    return VALID_PERMISSIONS.includes(permission);
}

/**
 * Récupérer les permissions d'un rôle.
 */
export function getRolePermissions(role) {
    if (!isValidRole(role)) {
        return [];
    }

    return [...ROLE_PERMISSIONS[role]];
}

/**
 * Vérifier si un rôle possède une permission.
 */
export function hasPermission(role, permission) {
    if (!isValidPermission(permission)) {
        return false;
    }

    return getRolePermissions(role).includes(
        permission
    );
}

/**
 * Vérifier toutes les permissions.
 */
export function hasAllPermissions(
    role,
    permissions = []
) {
    if (
        !Array.isArray(permissions) ||
        permissions.length === 0
    ) {
        return false;
    }

    return permissions.every(permission =>
        hasPermission(role, permission)
    );
}

/**
 * Vérifier au moins une permission.
 */
export function hasAnyPermission(
    role,
    permissions = []
) {
    if (
        !Array.isArray(permissions) ||
        permissions.length === 0
    ) {
        return false;
    }

    return permissions.some(permission =>
        hasPermission(role, permission)
    );
}

/**
 * Vérifier une permission utilisateur.
 */
export function can(user, permission) {
    if (!user || user.is_active !== true) {
        return false;
    }

    return hasPermission(
        user.role,
        permission
    );
}

/**
 * Vérifier toutes les permissions utilisateur.
 */
export function canAll(user, permissions) {
    if (!user || user.is_active !== true) {
        return false;
    }

    return hasAllPermissions(
        user.role,
        permissions
    );
}

/**
 * Vérifier au moins une permission utilisateur.
 */
export function canAny(user, permissions) {
    if (!user || user.is_active !== true) {
        return false;
    }

    return hasAnyPermission(
        user.role,
        permissions
    );
}
