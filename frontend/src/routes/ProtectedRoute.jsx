
import {
    Navigate,
    Outlet,
    useLocation
} from 'react-router-dom';

import {
    LoaderCircle,
    ShieldAlert
} from 'lucide-react';

import useAuth from '../hooks/useAuth.js';

export default function ProtectedRoute({
    children,
    roles = []
}) {
    const {
        loading,
        isAuthenticated,
        hasRole
    } = useAuth();

    const location = useLocation();

    if (loading) {
        return (
            <div className="auth-loading">
                <LoaderCircle
                    size={32}
                    className="auth-spinner"
                />

                <p>Chargement de la session...</p>
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location }}
            />
        );
    }

    if (
        roles.length > 0 &&
        !hasRole(...roles)
    ) {
        return (
            <div className="auth-forbidden">
                <ShieldAlert size={48} />

                <h2>Accès refusé</h2>

                <p>
                    Vous ne disposez pas des
                    permissions nécessaires.
                </p>
            </div>
        );
    }

    return children ?? <Outlet />;
}
