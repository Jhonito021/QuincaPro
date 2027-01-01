
import {
    createContext,
    useState,
    useEffect,
    useCallback,
    useRef
} from 'react';

import authService from '../modules/auth/auth.service.js';

import {
    configureAuthInterceptors
} from '../api/client.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);

    const [loading, setLoading] = useState(true);

    const [expiresAt, setExpiresAt] = useState(null);

    const [authenticating, setAuthenticating] =
        useState(false);

    const busyRef = useRef(false);

    const clearSession = useCallback(() => {
        authService.clearToken();

        setUser(null);
        setExpiresAt(null);
    }, []);

    useEffect(() => {
        let active = true;

        configureAuthInterceptors({
            getToken: authService.getToken,
            onUnauthorized: clearSession
        });

        async function initializeAuth() {
            try {
                if (authService.hasToken()) {
                    const currentUser =
                        await authService.me();

                    if (active) {
                        setUser(currentUser);
                    }
                }
            } catch {
                if (active) {
                    clearSession();
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        initializeAuth();

        return () => {
            active = false;

            configureAuthInterceptors();
        };
    }, [clearSession]);

    useEffect(() => {
        if (!expiresAt) {
            return;
        }

        const expiration = Date.parse(expiresAt);

        if (!Number.isFinite(expiration)) {
            clearSession();
            return;
        }

        const remaining = expiration - Date.now();

        if (remaining <= 0) {
            clearSession();
            return;
        }

        const timer = setTimeout(
            clearSession,
            remaining
        );

        return () => clearTimeout(timer);

    }, [expiresAt, clearSession]);

    const login = useCallback(
        async (username, password) => {
            if (busyRef.current) {
                throw new Error(
                    'Une authentification est déjà en cours.'
                );
            }

            busyRef.current = true;

            setAuthenticating(true);

            try {
                const result = await authService.login(
                    username,
                    password
                );

                const expiration =
                    Date.parse(result.expires_at);

                if (
                    !Number.isFinite(expiration) ||
                    expiration <= Date.now()
                ) {
                    clearSession();

                    throw new Error('Session invalide.');
                }

                setUser(result.user);

                setExpiresAt(result.expires_at);

                return result.user;

            } catch (error) {
                clearSession();
                throw error;

            } finally {
                busyRef.current = false;

                setAuthenticating(false);
            }
        },
        [clearSession]
    );

    const logout = useCallback(async () => {
        if (busyRef.current) {
            return;
        }

        busyRef.current = true;

        try {
            await authService.logout();

        } finally {
            clearSession();

            busyRef.current = false;
        }
    }, [clearSession]);

    const refreshUser = useCallback(async () => {
        const token = authService.getToken();

        if (!token) {
            return null;
        }

        const currentUser = await authService.me();

        if (authService.getToken() === token) {
            setUser(currentUser);
        }

        return currentUser;
    }, []);

    const hasRole = useCallback(
        (...roles) => {
            return Boolean(
                user?.is_active &&
                roles.includes(user.role)
            );
        },
        [user]
    );

    const value = {
        user,
        loading,
        authenticating,
        expiresAt,

        isAuthenticated: Boolean(
            user?.is_active &&
            authService.hasToken()
        ),

        isAdmin: user?.role === 'admin',

        isCashier: user?.role === 'cashier',

        login,
        logout,
        refreshUser,
        hasRole
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}
