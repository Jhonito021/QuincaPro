
/**
 * QuincaPro
 * Configuration centralisée des rôles utilisateurs.
 */

export const ROLES = Object.freeze({
    ADMIN: 'admin',
    CASHIER: 'cashier'
});

export const ROLE_LABELS = Object.freeze({
    [ROLES.ADMIN]: 'Administrateur',
    [ROLES.CASHIER]: 'Caissier'
});

export const VALID_ROLES = Object.freeze(
    Object.values(ROLES)
);

export const DEFAULT_ROLE = ROLES.CASHIER;

/**
 * Vérifier si un rôle est valide.
 */
export function isValidRole(role) {
    return VALID_ROLES.includes(role);
}

/**
 * Vérifier si un rôle est administrateur.
 */
export function isAdmin(role) {
    return role === ROLES.ADMIN;
}

/**
 * Vérifier si un rôle est caissier.
 */
export function isCashier(role) {
    return role === ROLES.CASHIER;
}

/**
 * Récupérer le libellé français d'un rôle.
 */
export function getRoleLabel(role) {
    return isValidRole(role)
        ? ROLE_LABELS[role]
        : 'Rôle inconnu';
}

/**
 * Récupérer les rôles disponibles.
 */
export function getAvailableRoles() {
    return VALID_ROLES.map(role => ({
        value: role,
        label: ROLE_LABELS[role]
    }));
}
