
import { ShieldAlert } from 'lucide-react';

import usePermissions from '../../hooks/usePermissions.js';

/**
 * Protéger un composant selon les permissions.
 */
export default function PermissionGuard({
    children,

    permission = null,

    permissions = [],

    roles = [],

    mode = 'all',

    fallback = null,

    loadingFallback = null,

    showDenied = false
}) {
    const {
        loading,
        isAuthenticated,
        isActive,
        can,
        canAll,
        canAny,
        hasRole
    } = usePermissions();

    /**
     * Attendre la vérification de la session.
     */
    if (loading) {
        return loadingFallback;
    }

    /**
     * Construire le message de refus.
     */
    function renderDenied() {
        if (fallback !== null) {
            return fallback;
        }

        if (!showDenied) {
            return null;
        }

        return (
            <div
                className="permission-denied"
                role="alert"
            >
                <ShieldAlert
                    size={32}
                    aria-hidden="true"
                />

                <h3>Accès refusé</h3>

                <p>
                    Vous ne disposez pas des
                    permissions nécessaires pour
                    accéder à cette fonctionnalité.
                </p>
            </div>
        );
    }

    /**
     * Vérifier l'authentification.
     */
    if (!isAuthenticated || !isActive) {
        return renderDenied();
    }

    /**
     * Refuser une configuration invalide.
     */
    if (
        !Array.isArray(permissions) ||
        !Array.isArray(roles) ||
        !['all', 'any'].includes(mode)
    ) {
        return renderDenied();
    }

    /**
     * Vérifier les rôles autorisés.
     */
    if (
        roles.length > 0 &&
        !hasRole(...roles)
    ) {
        return renderDenied();
    }

    /**
     * Vérifier une permission individuelle.
     */
    if (
        permission !== null &&
        !can(permission)
    ) {
        return renderDenied();
    }

    /**
     * Vérifier plusieurs permissions.
     */
    if (permissions.length > 0) {
        const allowed = mode === 'any'
            ? canAny(permissions)
            : canAll(permissions);

        if (!allowed) {
            return renderDenied();
        }
    }

    /**
     * Afficher le contenu autorisé.
     */
    return children;
}
