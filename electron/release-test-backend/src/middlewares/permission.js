
import {
    PERMISSIONS,
    isValidPermission,
    hasAllPermissions,
    hasAnyPermission
} from '../constants/permissions.js';

/**
 * Construire une erreur d'autorisation.
 */
function permissionError(message, statusCode) {
    const error = new Error(message);

    error.statusCode = statusCode;

    return error;
}

/**
 * Vérifier la configuration des permissions.
 */
function validatePermissions(permissions) {
    if (permissions.length === 0) {
        throw new Error(
            'Au moins une permission est obligatoire.'
        );
    }

    for (const permission of permissions) {
        if (!isValidPermission(permission)) {
            throw new Error(
                `Permission inconnue : ${permission}`
            );
        }
    }
}

/**
 * Vérifier que l'utilisateur est authentifié
 * et que son compte est actif.
 */
function validateUser(req) {
    if (!req.user) {
        throw permissionError(
            'Authentification requise.',
            401
        );
    }

    if (!req.user.is_active) {
        throw permissionError(
            'Votre compte est désactivé.',
            403
        );
    }

    return req.user;
}

/**
 * Exiger toutes les permissions indiquées.
 */
export function requirePermission(...permissions) {
    validatePermissions(permissions);

    return function permissionMiddleware(
        req,
        res,
        next
    ) {
        try {
            const user = validateUser(req);

            if (
                !hasAllPermissions(
                    user.role,
                    permissions
                )
            ) {
                throw permissionError(
                    'Vous ne disposez pas des permissions nécessaires.',
                    403
                );
            }

            return next();

        } catch (error) {
            return next(error);
        }
    };
}

/**
 * Exiger au moins une permission indiquée.
 */
export function requireAnyPermission(
    ...permissions
) {
    validatePermissions(permissions);

    return function permissionMiddleware(
        req,
        res,
        next
    ) {
        try {
            const user = validateUser(req);

            if (
                !hasAnyPermission(
                    user.role,
                    permissions
                )
            ) {
                throw permissionError(
                    'Vous ne disposez pas des permissions nécessaires.',
                    403
                );
            }

            return next();

        } catch (error) {
            return next(error);
        }
    };
}

/**
 * Permissions du module utilisateurs.
 */
export const canViewUsers = requirePermission(
    PERMISSIONS.USERS_VIEW
);

export const canCreateUsers = requirePermission(
    PERMISSIONS.USERS_CREATE
);

export const canUpdateUsers = requirePermission(
    PERMISSIONS.USERS_UPDATE
);

export const canChangeUserStatus = requirePermission(
    PERMISSIONS.USERS_CHANGE_STATUS
);

export const canResetUserPassword = requirePermission(
    PERMISSIONS.USERS_RESET_PASSWORD
);

export const canRevokeUserSessions = requirePermission(
    PERMISSIONS.USERS_REVOKE_SESSIONS
);

export const canDeleteUsers = requirePermission(
    PERMISSIONS.USERS_DELETE
);

export default requirePermission;
