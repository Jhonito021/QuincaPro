
import { useState } from 'react';

import {
    UserRound,
    LogOut,
    LoaderCircle
} from 'lucide-react';

import useAuth from '../../hooks/useAuth.js';

export default function UserMenu() {
    const { user, logout } = useAuth();

    const [loggingOut, setLoggingOut] =
        useState(false);

    async function handleLogout() {
        if (loggingOut) {
            return;
        }

        setLoggingOut(true);

        try {
            await logout();

        } catch {
            // La session frontend est effacée
            // même si le serveur est indisponible.

        } finally {
            setLoggingOut(false);
        }
    }

    if (!user) {
        return null;
    }

    const roleLabel =
        user.role === 'admin'
            ? 'Administrateur'
            : 'Caissier';

    return (
        <div className="header-user-menu">

            <div className="header-user-avatar">
                <UserRound size={21} />
            </div>

            <div className="header-user-info">
                <strong>{user.name}</strong>

                <span>{roleLabel}</span>
            </div>

            <button
                type="button"
                className="header-logout-button"
                onClick={handleLogout}
                disabled={loggingOut}
                title="Se déconnecter"
                aria-label="Se déconnecter"
            >
                {loggingOut ? (
                    <LoaderCircle
                        size={20}
                        className="auth-spinner"
                    />
                ) : (
                    <LogOut size={20} />
                )}
            </button>

        </div>
    );
}
