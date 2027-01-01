
const VALID_ROLES = Object.freeze([
    'admin',
    'cashier'
]);

/**
 * Autoriser uniquement les rôles spécifiés.
 */
export function requireRole(...allowedRoles) {
    if (
        allowedRoles.length === 0 ||
        allowedRoles.some(
            role => !VALID_ROLES.includes(role)
        )
    ) {
        throw new Error(
            'Configuration des rôles invalide.'
        );
    }

    return function roleMiddleware(req, res, next) {
        if (!req.user) {
            const error = new Error(
                'Authentification requise.'
            );

            error.statusCode = 401;

            return next(error);
        }

        if (
            !req.user.is_active ||
            !allowedRoles.includes(req.user.role)
        ) {
            const error = new Error(
                'Accès non autorisé.'
            );

            error.statusCode = 403;

            return next(error);
        }

        return next();
    };
}

/**
 * Accès administrateur uniquement.
 */
export const adminOnly = requireRole('admin');

/**
 * Accès administrateur et caissier.
 */
export const adminOrCashier = requireRole(
    'admin',
    'cashier'
);

export default requireRole;
