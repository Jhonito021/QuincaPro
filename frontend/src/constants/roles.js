
/**
 * Rôles disponibles dans QuincaPro.
 */
export const ROLES = Object.freeze({
    ADMIN: 'admin',
    CASHIER: 'cashier'
});

/**
 * Libellés des rôles.
 */
export const ROLE_LABELS = Object.freeze({
    [ROLES.ADMIN]: 'Administrateur',
    [ROLES.CASHIER]: 'Caissier'
});

/**
 * Descriptions des rôles.
 */
export const ROLE_DESCRIPTIONS = Object.freeze({
    [ROLES.ADMIN]:
        'Accès complet à toutes les fonctionnalités.',

    [ROLES.CASHIER]:
        'Gestion des ventes et des clients, consultation des produits.'
});

/**
 * Couleurs des rôles.
 */
export const ROLE_COLORS = Object.freeze({
    [ROLES.ADMIN]: 'purple',
    [ROLES.CASHIER]: 'blue'
});

/**
 * Liste des rôles valides.
 */
export const VALID_ROLES = Object.freeze(
    Object.values(ROLES)
);

/**
 * Rôle par défaut.
 */
export const DEFAULT_ROLE = ROLES.CASHIER;

/**
 * Vérifier la validité d'un rôle.
 */
export function isValidRole(role) {
    return VALID_ROLES.includes(role);
}

/**
 * Vérifier si le rôle est administrateur.
 */
export function isAdmin(role) {
    return role === ROLES.ADMIN;
}

/**
 * Vérifier si le rôle est caissier.
 */
export function isCashier(role) {
    return role === ROLES.CASHIER;
}

/**
 * Récupérer le libellé d'un rôle.
 */
export function getRoleLabel(role) {
    return isValidRole(role)
        ? ROLE_LABELS[role]
        : 'Rôle inconnu';
}

/**
 * Récupérer la description.
 */
export function getRoleDescription(role) {
    return isValidRole(role)
        ? ROLE_DESCRIPTIONS[role]
        : 'Aucune description disponible.';
}

/**
 * Récupérer la couleur.
 */
export function getRoleColor(role) {
    return isValidRole(role)
        ? ROLE_COLORS[role]
        : 'gray';
}

/**
 * Récupérer les rôles pour les formulaires.
 */
export function getAvailableRoles() {
    return VALID_ROLES.map(role => ({
        value: role,
        label: getRoleLabel(role),
        description: getRoleDescription(role),
        color: getRoleColor(role)
    }));
}
