
import { useCallback, useMemo } from 'react';

import useAuth from './useAuth.js';

import {
    PERMISSIONS,
    getRolePermissions,
    can as checkPermission,
    canAll as checkAllPermissions,
    canAny as checkAnyPermission
} from '../constants/permissions.js';

import {
    ROLES
} from '../constants/roles.js';

export function usePermissions() {
    const {
        user,
        loading,
        isAuthenticated
    } = useAuth();

    /**
     * Vérifier si le compte est actif.
     */
    const isActive = Boolean(
        isAuthenticated &&
        user?.is_active === true
    );

    /**
     * Rôle de l'utilisateur.
     */
    const role = isActive
        ? user.role
        : null;

    /**
     * Liste des permissions disponibles.
     */
    const permissions = useMemo(() => {
        if (!isActive) {
            return [];
        }

        return getRolePermissions(role);

    }, [isActive, role]);

    /**
     * Vérifier une permission.
     */
    const can = useCallback(permission => {
        return isActive &&
            checkPermission(user, permission);

    }, [user, isActive]);

    /**
     * Vérifier toutes les permissions.
     */
    const canAll = useCallback(requiredPermissions => {
        return isActive &&
            checkAllPermissions(
                user,
                requiredPermissions
            );

    }, [user, isActive]);

    /**
     * Vérifier au moins une permission.
     */
    const canAny = useCallback(requiredPermissions => {
        return isActive &&
            checkAnyPermission(
                user,
                requiredPermissions
            );

    }, [user, isActive]);

    /**
     * Vérifier un ou plusieurs rôles.
     */
    const hasRole = useCallback((...roles) => {
        return isActive &&
            roles.includes(role);

    }, [isActive, role]);

    return {
        user,
        role,
        loading,
        isAuthenticated,
        isActive,

        isAdmin:
            isActive && role === ROLES.ADMIN,

        isCashier:
            isActive && role === ROLES.CASHIER,

        permissions,

        can,
        canAll,
        canAny,
        hasRole,

        // Gestion des utilisateurs
        canViewUsers:
            can(PERMISSIONS.USERS_VIEW),

        canCreateUsers:
            can(PERMISSIONS.USERS_CREATE),

        canUpdateUsers:
            can(PERMISSIONS.USERS_UPDATE),

        canChangeUserStatus:
            can(PERMISSIONS.USERS_CHANGE_STATUS),

        canResetUserPassword:
            can(PERMISSIONS.USERS_RESET_PASSWORD),

        canRevokeUserSessions:
            can(PERMISSIONS.USERS_REVOKE_SESSIONS),

        canDeleteUsers:
            can(PERMISSIONS.USERS_DELETE)
    };
}

export default usePermissions;
