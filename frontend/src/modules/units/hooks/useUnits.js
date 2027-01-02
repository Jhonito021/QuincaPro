
import {
    useState,
    useEffect,
    useCallback,
    useRef
} from 'react';

import unitsService from '../units.service.js';

import usePermissions from '../../../hooks/usePermissions.js';

import {
    PERMISSIONS
} from '../../../constants/permissions.js';

const INITIAL_FILTERS = {
    search: '',
    status: 'all'
};

const INITIAL_STATS = {
    total: 0,
    active: 0,
    inactive: 0
};

function getErrorMessage(error, fallback) {
    return (
        error?.userMessage ||
        error?.response?.data?.message ||
        fallback
    );
}

export function useUnits() {
    const { can, user } = usePermissions();

    const canView = can(PERMISSIONS.UNITS_VIEW);
    const canManage = can(PERMISSIONS.UNITS_MANAGE);

    const actorId = user?.id ?? null;

    const [units, setUnits] = useState([]);
    const [stats, setStats] = useState(INITIAL_STATS);

    const [filters, setFilters] = useState(INITIAL_FILTERS);
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(20);

    const [pagination, setPagination] = useState({
        page: 1,
        limit: 20,
        total: 0,
        total_pages: 0
    });

    const [loading, setLoading] = useState(true);
    const [statsLoading, setStatsLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState(null);
    const [statsError, setStatsError] = useState(null);
    const [actionError, setActionError] = useState(null);
    const [success, setSuccess] = useState(null);

    const mountedRef = useRef(false);
    const savingRef = useRef(false);
    const listRequestRef = useRef(0);
    const statsRequestRef = useRef(0);
    const scopeRef = useRef(0);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
            scopeRef.current++;
            listRequestRef.current++;
            statsRequestRef.current++;
        };
    }, []);

    useEffect(() => {
        scopeRef.current++;
        listRequestRef.current++;
        statsRequestRef.current++;

        setUnits([]);
        setStats(INITIAL_STATS);
        setError(null);
        setStatsError(null);
        setActionError(null);
        setSuccess(null);
        setPage(1);

        setPagination({
            page: 1,
            limit,
            total: 0,
            total_pages: 0
        });
    }, [actorId, canView, canManage]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(filters.search.trim());
        }, 350);

        return () => clearTimeout(timer);
    }, [filters.search]);

    const loadUnits = useCallback(async () => {
        const requestId = ++listRequestRef.current;

        if (!canView) {
            setUnits([]);
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const result = await unitsService.getUnits({
                page,
                limit,
                search: debouncedSearch,
                status: filters.status
            });

            if (
                !mountedRef.current ||
                requestId !== listRequestRef.current
            ) {
                return;
            }

            const lastPage = Math.max(
                1,
                Number(result.pagination?.total_pages) || 0
            );

            if (page > lastPage) {
                setPage(lastPage);
                return;
            }

            setUnits(result.data);
            setPagination(result.pagination);

        } catch (error) {
            if (
                mountedRef.current &&
                requestId === listRequestRef.current
            ) {
                setUnits([]);

                setError(getErrorMessage(
                    error,
                    'Impossible de charger les unités.'
                ));
            }
        } finally {
            if (
                mountedRef.current &&
                requestId === listRequestRef.current
            ) {
                setLoading(false);
            }
        }
    }, [
        actorId,
        canView,
        page,
        limit,
        debouncedSearch,
        filters.status
    ]);

    const loadStats = useCallback(async () => {
        const requestId = ++statsRequestRef.current;

        if (!canManage) {
            setStats(INITIAL_STATS);
            setStatsLoading(false);
            return;
        }

        setStatsLoading(true);
        setStatsError(null);

        try {
            const result = await unitsService.getStats();

            if (
                mountedRef.current &&
                requestId === statsRequestRef.current
            ) {
                setStats(result);
            }
        } catch (error) {
            if (
                mountedRef.current &&
                requestId === statsRequestRef.current
            ) {
                setStatsError(getErrorMessage(
                    error,
                    'Impossible de charger les statistiques.'
                ));
            }
        } finally {
            if (
                mountedRef.current &&
                requestId === statsRequestRef.current
            ) {
                setStatsLoading(false);
            }
        }
    }, [actorId, canManage]);

    useEffect(() => {
        void loadUnits();
    }, [loadUnits]);

    useEffect(() => {
        void loadStats();
    }, [loadStats]);

    const updateFilters = useCallback((changes) => {
        setFilters(previous => ({
            ...previous,
            ...changes
        }));

        setPage(1);
    }, []);

    const resetFilters = useCallback(() => {
        setFilters({ ...INITIAL_FILTERS });
        setDebouncedSearch('');
        setPage(1);
    }, []);

    const changePage = useCallback((value) => {
        const nextPage = Number(value);

        if (Number.isInteger(nextPage) && nextPage >= 1) {
            setPage(nextPage);
        }
    }, []);

    const changeLimit = useCallback((value) => {
        const nextLimit = Number(value);

        if ([10, 20, 50, 100].includes(nextLimit)) {
            setLimit(nextLimit);
            setPage(1);
        }
    }, []);

    const refresh = useCallback(async () => {
        await Promise.all([
            loadUnits(),
            loadStats()
        ]);
    }, [loadUnits, loadStats]);

    const clearMessages = useCallback(() => {
        setActionError(null);
        setSuccess(null);
    }, []);

    const executeAction = useCallback(async (
        action,
        successMessage
    ) => {
        if (!canManage) {
            return {
                success: false,
                message: 'Action non autorisée.'
            };
        }

        if (savingRef.current) {
            return {
                success: false,
                message: 'Une opération est déjà en cours.'
            };
        }

        const scope = scopeRef.current;

        savingRef.current = true;
        setSaving(true);
        clearMessages();

        try {
            const data = await action();

            if (
                mountedRef.current &&
                scope === scopeRef.current
            ) {
                setSuccess(successMessage);
                await refresh();
            }

            return {
                success: true,
                data,
                message: successMessage
            };
        } catch (error) {
            const message = getErrorMessage(
                error,
                'Impossible de réaliser cette opération.'
            );

            if (
                mountedRef.current &&
                scope === scopeRef.current
            ) {
                setActionError(message);
            }

            return {
                success: false,
                message,
                errors: error?.response?.data?.errors || {}
            };
        } finally {
            savingRef.current = false;

            if (mountedRef.current) {
                setSaving(false);
            }
        }
    }, [canManage, clearMessages, refresh]);

    const createUnit = useCallback((data) => {
        return executeAction(
            () => unitsService.createUnit(data),
            'Unité créée avec succès.'
        );
    }, [executeAction]);

    const updateUnit = useCallback((id, data) => {
        return executeAction(
            () => unitsService.updateUnit(id, data),
            'Unité modifiée avec succès.'
        );
    }, [executeAction]);

    const changeStatus = useCallback((id, isActive) => {
        return executeAction(
            () => unitsService.changeStatus(id, isActive),
            isActive
                ? 'Unité activée avec succès.'
                : 'Unité désactivée avec succès.'
        );
    }, [executeAction]);

    const deleteUnit = useCallback((id) => {
        return executeAction(
            () => unitsService.deleteUnit(id),
            'Unité supprimée avec succès.'
        );
    }, [executeAction]);

    return {
        units,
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
        canView,
        canManage,
        loadUnits,
        loadStats,
        updateFilters,
        resetFilters,
        changePage,
        changeLimit,
        refresh,
        clearMessages,
        createUnit,
        updateUnit,
        changeStatus,
        deleteUnit
    };
}

export default useUnits;

