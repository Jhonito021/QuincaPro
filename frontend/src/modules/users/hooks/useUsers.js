
import {
    useState,
    useEffect,
    useCallback,
    useRef
} from 'react';

import usersService from '../users.service.js';

import usePermissions from '../../../hooks/usePermissions.js';

const INITIAL_FILTERS = {
    search: '',
    role: '',
    status: 'all'
};

const INITIAL_STATS = {
    total: 0,
    active: 0,
    inactive: 0,
    admins: 0,
    cashiers: 0
};

const INITIAL_PAGINATION = {
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 0
};

function getErrorMessage(error) {
    return (
        error?.userMessage ||
        error?.response?.data?.message ||
        'Une erreur est survenue.'
    );
}

export function useUsers() {
    const { canViewUsers, user } = usePermissions();

    const [users, setUsers] = useState([]);
    const [stats, setStats] = useState(INITIAL_STATS);

    const [filters, setFilters] = useState(
        INITIAL_FILTERS
    );

    const [debouncedSearch, setDebouncedSearch] =
        useState('');

    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(20);

    const [pagination, setPagination] = useState(
        INITIAL_PAGINATION
    );

    const [loading, setLoading] = useState(true);
    const [statsLoading, setStatsLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState(null);
    const [statsError, setStatsError] = useState(null);
    const [actionError, setActionError] = useState(null);
    const [success, setSuccess] = useState(null);

    const listRequest = useRef(0);
    const statsRequest = useRef(0);
    const savingRef = useRef(false);
    const mountedRef = useRef(false);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
            listRequest.current++;
            statsRequest.current++;
        };
    }, []);

    /**
     * Recherche différée de 350 ms.
     */
    useEffect(() => {
        const timeout = setTimeout(() => {
            setDebouncedSearch(filters.search.trim());
        }, 350);

        return () => clearTimeout(timeout);

    }, [filters.search]);

    /**
     * Charger la liste des utilisateurs.
     */
    const loadUsers = useCallback(async () => {
        const requestId = ++listRequest.current;

        if (!canViewUsers) {
            setUsers([]);
            setPagination(INITIAL_PAGINATION);
            setLoading(false);
            return false;
        }

        setLoading(true);
        setError(null);

        try {
            const result = await usersService.getUsers({
                page,
                limit,
                search: debouncedSearch,
                role: filters.role,
                status: filters.status
            });

            if (requestId !== listRequest.current) {
                return false;
            }

            const lastPage = Math.max(
                1,
                result.pagination.total_pages
            );

            if (page > lastPage) {
                setPage(lastPage);
                return true;
            }

            setUsers(result.data);
            setPagination(result.pagination);

            return true;

        } catch (error) {
            if (requestId === listRequest.current) {
                setError(getErrorMessage(error));
                setUsers([]);
                setPagination(INITIAL_PAGINATION);
            }

            return false;

        } finally {
            if (requestId === listRequest.current) {
                setLoading(false);
            }
        }

    }, [
        canViewUsers,
        page,
        limit,
        debouncedSearch,
        filters.role,
        filters.status
    ]);

    /**
     * Charger les statistiques globales.
     */
    const loadStats = useCallback(async () => {
        const requestId = ++statsRequest.current;

        if (!canViewUsers) {
            setStats(INITIAL_STATS);
            setStatsLoading(false);
            return false;
        }

        setStatsLoading(true);
        setStatsError(null);

        try {
            const result = await usersService.getStats();

            if (requestId !== statsRequest.current) {
                return false;
            }

            setStats({
                ...INITIAL_STATS,
                ...result
            });

            return true;

        } catch (error) {
            if (requestId === statsRequest.current) {
                setStatsError(getErrorMessage(error));
            }

            return false;

        } finally {
            if (requestId === statsRequest.current) {
                setStatsLoading(false);
            }
        }

    }, [canViewUsers]);

    /**
     * Chargement automatique de la liste.
     */
    useEffect(() => {
        void loadUsers();

        return () => {
            listRequest.current++;
        };

    }, [loadUsers, user?.id]);

    /**
     * Chargement automatique des statistiques.
     */
    useEffect(() => {
        void loadStats();

        return () => {
            statsRequest.current++;
        };

    }, [loadStats, user?.id]);

    /**
     * Effacer automatiquement le message de succès.
     */
    useEffect(() => {
        if (!success) {
            return;
        }

        const timeout = setTimeout(() => {
            setSuccess(null);
        }, 5000);

        return () => clearTimeout(timeout);

    }, [success]);

    /**
     * Modifier les filtres.
     */
    const updateFilters = useCallback(values => {
        setFilters(previous => ({
            ...previous,
            ...values
        }));

        setPage(1);
    }, []);

    /**
     * Réinitialiser les filtres.
     */
    const resetFilters = useCallback(() => {
        setFilters({ ...INITIAL_FILTERS });
        setDebouncedSearch('');
        setPage(1);
    }, []);

    /**
     * Modifier la page.
     */
    const changePage = useCallback(value => {
        const nextPage = Number(value);

        if (
            Number.isInteger(nextPage) &&
            nextPage >= 1
        ) {
            setPage(nextPage);
        }
    }, []);

    /**
     * Modifier le nombre de lignes.
     */
    const changeLimit = useCallback(value => {
        const nextLimit = Number(value);

        if ([10, 20, 50, 100].includes(nextLimit)) {
            setLimit(nextLimit);
            setPage(1);
        }
    }, []);

    /**
     * Actualiser les données.
     */
    const refresh = useCallback(async () => {
        const results = await Promise.all([
            loadUsers(),
            loadStats()
        ]);

        return results.every(Boolean);

    }, [loadUsers, loadStats]);

    /**
     * Exécuter une opération de gestion.
     */
    const executeAction = useCallback(async (
        action,
        successMessage
    ) => {
        if (savingRef.current) {
            return {
                success: false,
                message: 'Une opération est déjà en cours.'
            };
        }

        savingRef.current = true;

        setSaving(true);
        setActionError(null);
        setSuccess(null);

        try {
            const data = await action();

            if (!mountedRef.current) {
                return { success: true, data };
            }

            const refreshed = await refresh();

            if (mountedRef.current) {
                setSuccess(
                    refreshed
                        ? successMessage
                        : `${successMessage} Actualisation à vérifier.`
                );
            }

            return {
                success: true,
                data,
                refreshed
            };

        } catch (error) {
            const message = getErrorMessage(error);

            if (mountedRef.current) {
                setActionError(message);
            }

            return {
                success: false,
                message
            };

        } finally {
            savingRef.current = false;

            if (mountedRef.current) {
                setSaving(false);
            }
        }

    }, [refresh]);

    /**
     * Créer un utilisateur.
     */
    const createUser = useCallback(data => {
        return executeAction(
            () => usersService.createUser(data),
            'Utilisateur créé avec succès.'
        );

    }, [executeAction]);

    /**
     * Modifier un utilisateur.
     */
    const updateUser = useCallback((id, data) => {
        return executeAction(
            () => usersService.updateUser(id, data),
            'Utilisateur modifié avec succès.'
        );

    }, [executeAction]);

    /**
     * Activer ou désactiver un utilisateur.
     */
    const changeStatus = useCallback((id, isActive) => {
        return executeAction(
            () => usersService.changeStatus(id, isActive),
            isActive
                ? 'Utilisateur activé avec succès.'
                : 'Utilisateur désactivé avec succès.'
        );

    }, [executeAction]);

    /**
     * Réinitialiser un mot de passe.
     */
    const resetPassword = useCallback((
        id,
        password,
        confirmation
    ) => {
        return executeAction(
            () => usersService.resetPassword(
                id,
                password,
                confirmation
            ),
            'Mot de passe réinitialisé avec succès.'
        );

    }, [executeAction]);

    /**
     * Révoquer les sessions.
     */
    const revokeSessions = useCallback(id => {
        return executeAction(
            () => usersService.revokeSessions(id),
            'Sessions révoquées avec succès.'
        );

    }, [executeAction]);

    /**
     * Supprimer un utilisateur.
     */
    const deleteUser = useCallback(id => {
        return executeAction(
            () => usersService.deleteUser(id),
            'Utilisateur supprimé avec succès.'
        );

    }, [executeAction]);

    /**
     * Effacer les notifications.
     */
    const clearMessages = useCallback(() => {
        setActionError(null);
        setSuccess(null);
    }, []);

    return {
        users,
        stats,
        filters,
        pagination,

        page,
        limit,

        loading,
        statsLoading,
        saving,

        error,
        statsError,
        actionError,
        success,

        loadUsers,
        loadStats,
        refresh,

        updateFilters,
        resetFilters,
        changePage,
        changeLimit,

        createUser,
        updateUser,
        changeStatus,
        resetPassword,
        revokeSessions,
        deleteUser,

        clearMessages
    };
}

export default useUsers;
