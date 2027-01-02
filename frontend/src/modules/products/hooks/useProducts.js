
import {
    useState,
    useEffect,
    useCallback,
    useRef
} from 'react';

import productsService
    from '../products.service.js';

import categoriesService
    from '../../categories/categories.service.js';

import unitsService
    from '../../units/units.service.js';

import usePermissions
    from '../../../hooks/usePermissions.js';

import {
    PERMISSIONS
} from '../../../constants/permissions.js';

/* ========================================
   CONFIGURATION INITIALE
   ======================================== */

const INITIAL_FILTERS = {
    search: '',
    status: 'all',
    stock: 'all',
    category_id: '',
    unit_id: ''
};

const INITIAL_STATS = {
    total: 0,
    active: 0,
    inactive: 0,
    low_stock: 0,
    out_of_stock: 0
};

const INITIAL_PAGINATION = {
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 0
};

const ALLOWED_LIMITS = [
    10,
    20,
    50,
    100
];

/* ========================================
   FONCTIONS UTILITAIRES
   ======================================== */

function getErrorMessage(error, fallback) {
    return (
        error?.response?.data?.message ||
        error?.userMessage ||
        error?.message ||
        fallback
    );
}

async function loadAllCatalogItems(fetchPage) {
    const items = [];
    const limit = 100;

    let page = 1;

    while (true) {
        const result = await fetchPage({
            page,
            limit,
            status: 'all'
        });

        if (
            !Array.isArray(result?.data) ||
            !result?.pagination
        ) {
            throw new Error(
                'Réponse du catalogue invalide.'
            );
        }

        const totalPages = Number(
            result.pagination.total_pages
        );

        if (
            !Number.isSafeInteger(totalPages) ||
            totalPages < 0
        ) {
            throw new Error(
                'Pagination du catalogue invalide.'
            );
        }

        items.push(...result.data);

        if (
            page >= totalPages ||
            result.data.length === 0
        ) {
            break;
        }

        page++;
    }

    return Array.from(
        new Map(
            items.map(item => [item.id, item])
        ).values()
    );
}

/* ========================================
   HOOK PRODUITS
   ======================================== */

export function useProducts() {
    const { user, can } = usePermissions();

    const actorId = user?.id;

    const canView =
        can(PERMISSIONS.PRODUCTS_VIEW);

    const canCreate =
        can(PERMISSIONS.PRODUCTS_CREATE);

    const canUpdate =
        can(PERMISSIONS.PRODUCTS_UPDATE);

    const canDelete =
        can(PERMISSIONS.PRODUCTS_DELETE);

    const canViewStats = canUpdate;

    const canManage =
        canCreate ||
        canUpdate ||
        canDelete;

    /* ========================================
       ETATS
       ======================================== */

    const [products, setProducts] =
        useState([]);

    const [categories, setCategories] =
        useState([]);

    const [units, setUnits] =
        useState([]);

    const [stats, setStats] = useState({
        ...INITIAL_STATS
    });

    const [filters, setFilters] = useState({
        ...INITIAL_FILTERS
    });

    const [debouncedSearch, setDebouncedSearch] =
        useState('');

    const [page, setPage] =
        useState(1);

    const [limit, setLimit] =
        useState(20);

    const [pagination, setPagination] =
        useState({
            ...INITIAL_PAGINATION
        });

    const [loading, setLoading] =
        useState(true);

    const [statsLoading, setStatsLoading] =
        useState(false);

    const [catalogLoading, setCatalogLoading] =
        useState(false);

    const [saving, setSaving] =
        useState(false);

    const [error, setError] =
        useState(null);

    const [statsError, setStatsError] =
        useState(null);

    const [catalogError, setCatalogError] =
        useState(null);

    const [actionError, setActionError] =
        useState(null);

    const [success, setSuccess] =
        useState(null);

    /* ========================================
       REFERENCES DE SECURITE
       ======================================== */

    const mountedRef = useRef(false);

    const savingRef = useRef(false);

    const scopeRef = useRef(0);

    const listRequestRef = useRef(0);

    const statsRequestRef = useRef(0);

    const catalogRequestRef = useRef(0);

    /* ========================================
       CYCLE DE VIE
       ======================================== */

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;

            scopeRef.current++;

            listRequestRef.current++;
            statsRequestRef.current++;
            catalogRequestRef.current++;
        };
    }, []);

    /* ========================================
       CHANGEMENT UTILISATEUR / PERMISSIONS
       ======================================== */

    useEffect(() => {
        scopeRef.current++;

        listRequestRef.current++;
        statsRequestRef.current++;
        catalogRequestRef.current++;

        setProducts([]);
        setCategories([]);
        setUnits([]);

        setStats({
            ...INITIAL_STATS
        });

        setPagination({
            ...INITIAL_PAGINATION
        });

        setFilters({
            ...INITIAL_FILTERS
        });

        setDebouncedSearch('');

        setPage(1);
        setLimit(20);

        setLoading(Boolean(actorId && canView));
        setStatsLoading(false);
        setCatalogLoading(false);

        setError(null);
        setStatsError(null);
        setCatalogError(null);
        setActionError(null);
        setSuccess(null);

    }, [
        actorId,
        canView,
        canCreate,
        canUpdate,
        canDelete
    ]);

    /* ========================================
       RECHERCHE TEMPORISEE
       ======================================== */

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(
                filters.search.trim()
            );
        }, 350);

        return () => {
            clearTimeout(timer);
        };
    }, [filters.search]);

    /* ========================================
       CHARGEMENT DES PRODUITS
       ======================================== */

    const loadProducts = useCallback(async () => {
        const requestId =
            ++listRequestRef.current;

        const scope = scopeRef.current;

        function isCurrent() {
            return (
                mountedRef.current &&
                scope === scopeRef.current &&
                requestId === listRequestRef.current
            );
        }

        if (!actorId || !canView) {
            setProducts([]);

            setPagination({
                ...INITIAL_PAGINATION,
                limit
            });

            setLoading(false);
            setError(null);

            return;
        }

        setLoading(true);
        setError(null);

        try {
            const params = {
                page,
                limit,
                search: debouncedSearch,
                status: filters.status,
                stock: filters.stock
            };

            if (filters.category_id) {
                params.category_id =
                    filters.category_id;
            }

            if (filters.unit_id) {
                params.unit_id =
                    filters.unit_id;
            }

            const result =
                await productsService.getProducts(
                    params
                );

            if (!isCurrent()) return;

            const data = Array.isArray(result.data)
                ? result.data
                : [];

            const nextPagination =
                result.pagination || {
                    page,
                    limit,
                    total: data.length,
                    total_pages: data.length > 0
                        ? 1
                        : 0
                };

            const totalPages = Math.max(
                1,
                Number(
                    nextPagination.total_pages
                ) || 0
            );

            if (page > totalPages) {
                setPage(totalPages);
                return;
            }

            setProducts(data);

            setPagination({
                ...nextPagination
            });

        } catch (error) {
            if (!isCurrent()) return;

            setProducts([]);

            setPagination({
                ...INITIAL_PAGINATION,
                page,
                limit
            });

            setError(
                getErrorMessage(
                    error,
                    'Impossible de charger les produits.'
                )
            );

        } finally {
            if (isCurrent()) {
                setLoading(false);
            }
        }

    }, [
        actorId,
        canView,
        canCreate,
        canUpdate,
        canDelete,
        page,
        limit,
        debouncedSearch,
        filters.status,
        filters.stock,
        filters.category_id,
        filters.unit_id
    ]);

    /* ========================================
       CHARGEMENT DES STATISTIQUES
       ======================================== */

    const loadStats = useCallback(async () => {
        const requestId =
            ++statsRequestRef.current;

        const scope = scopeRef.current;

        function isCurrent() {
            return (
                mountedRef.current &&
                scope === scopeRef.current &&
                requestId === statsRequestRef.current
            );
        }

        if (!actorId || !canViewStats) {
            setStats({
                ...INITIAL_STATS
            });

            setStatsLoading(false);
            setStatsError(null);

            return;
        }

        setStatsLoading(true);
        setStatsError(null);

        try {
            const result =
                await productsService.getStats();

            if (!isCurrent()) return;

            setStats({
                ...INITIAL_STATS,
                ...result
            });

        } catch (error) {
            if (!isCurrent()) return;

            setStats({
                ...INITIAL_STATS
            });

            setStatsError(
                getErrorMessage(
                    error,
                    'Impossible de charger les statistiques.'
                )
            );

        } finally {
            if (isCurrent()) {
                setStatsLoading(false);
            }
        }

    }, [
        actorId,
        canView,
        canCreate,
        canUpdate,
        canDelete,
        canViewStats
    ]);

    /* ========================================
       CHARGEMENT DES CATEGORIES ET UNITES
       ======================================== */

    const loadCatalogs = useCallback(async () => {
        const requestId =
            ++catalogRequestRef.current;

        const scope = scopeRef.current;

        function isCurrent() {
            return (
                mountedRef.current &&
                scope === scopeRef.current &&
                requestId === catalogRequestRef.current
            );
        }

        if (!actorId || !canView) {
            setCategories([]);
            setUnits([]);

            setCatalogLoading(false);
            setCatalogError(null);

            return;
        }

        setCatalogLoading(true);
        setCatalogError(null);

        try {
            const [
                categoriesData,
                unitsData
            ] = await Promise.all([
                loadAllCatalogItems(
                    params =>
                        categoriesService.getCategories(
                            params
                        )
                ),

                loadAllCatalogItems(
                    params =>
                        unitsService.getUnits(
                            params
                        )
                )
            ]);

            if (!isCurrent()) return;

            setCategories(categoriesData);

            setUnits(unitsData);

        } catch (error) {
            if (!isCurrent()) return;

            setCategories([]);
            setUnits([]);

            setCatalogError(
                getErrorMessage(
                    error,
                    'Impossible de charger les catégories et unités.'
                )
            );

        } finally {
            if (isCurrent()) {
                setCatalogLoading(false);
            }
        }

    }, [
        actorId,
        canView,
        canCreate,
        canUpdate,
        canDelete
    ]);

    /* ========================================
       CHARGEMENT AUTOMATIQUE
       ======================================== */

    useEffect(() => {
        loadProducts();
    }, [loadProducts]);

    useEffect(() => {
        loadStats();
    }, [loadStats]);

    useEffect(() => {
        loadCatalogs();
    }, [loadCatalogs]);

    /* ========================================
       GESTION DES FILTRES
       ======================================== */

    const updateFilters = useCallback(
        (newFilters = {}) => {
            setFilters(previous => ({
                ...previous,
                ...newFilters
            }));

            setPage(1);
        },
        []
    );

    const resetFilters = useCallback(() => {
        setFilters({
            ...INITIAL_FILTERS
        });

        setDebouncedSearch('');

        setPage(1);
    }, []);

    /* ========================================
       PAGINATION
       ======================================== */

    const changePage = useCallback(
        newPage => {
            const value = Number(newPage);

            if (
                !Number.isInteger(value) ||
                value < 1
            ) {
                return;
            }

            setPage(value);
        },
        []
    );

    const changeLimit = useCallback(
        newLimit => {
            const value = Number(newLimit);

            if (!ALLOWED_LIMITS.includes(value)) {
                return;
            }

            setLimit(value);

            setPage(1);
        },
        []
    );

    /* ========================================
       ACTUALISATION
       ======================================== */

    const refresh = useCallback(async () => {
        await Promise.all([
            loadProducts(),
            loadStats(),
            loadCatalogs()
        ]);
    }, [
        loadProducts,
        loadStats,
        loadCatalogs
    ]);

    /* ========================================
       GESTION DES MESSAGES
       ======================================== */

    const clearMessages = useCallback(() => {
        setActionError(null);
        setSuccess(null);
    }, []);

    /* ========================================
       EXECUTION SECURISEE DES ACTIONS
       ======================================== */

    const executeAction = useCallback(
        async (
            allowed,
            action,
            successMessage
        ) => {
            if (
                !actorId ||
                !allowed
            ) {
                return {
                    success: false,
                    message: 'Action non autorisée.',
                    errors: {}
                };
            }

            if (savingRef.current) {
                return {
                    success: false,
                    message: 'Une opération est déjà en cours.',
                    errors: {}
                };
            }

            const scope = scopeRef.current;

            function isCurrent() {
                return (
                    mountedRef.current &&
                    scope === scopeRef.current
                );
            }

            savingRef.current = true;

            setSaving(true);

            setActionError(null);
            setSuccess(null);

            try {
                const data = await action();

                if (isCurrent()) {
                    setSuccess(successMessage);

                    await refresh();
                }

                return {
                    success: true,
                    data,
                    message: successMessage
                };

            } catch (error) {
                const message =
                    getErrorMessage(
                        error,
                        'Une erreur est survenue.'
                    );

                const errors =
                    error?.response?.data?.errors ||
                    {};

                if (isCurrent()) {
                    setActionError(message);
                }

                return {
                    success: false,
                    message,
                    errors
                };

            } finally {
                savingRef.current = false;

                if (mountedRef.current) {
                    setSaving(false);
                }
            }
        },
        [
            actorId,
            refresh
        ]
    );

    /* ========================================
       CREATION D'UN PRODUIT
       ======================================== */

    const createProduct = useCallback(
        data => executeAction(
            canCreate,

            () => productsService.createProduct(
                data
            ),

            'Produit créé avec succès.'
        ),
        [
            canCreate,
            executeAction
        ]
    );

    /* ========================================
       MODIFICATION D'UN PRODUIT
       ======================================== */

    const updateProduct = useCallback(
        (id, data) => executeAction(
            canUpdate,

            () => productsService.updateProduct(
                id,
                data
            ),

            'Produit modifié avec succès.'
        ),
        [
            canUpdate,
            executeAction
        ]
    );

    /* ========================================
       ACTIVATION / DESACTIVATION
       ======================================== */

    const changeStatus = useCallback(
        (id, isActive) => {
            if (typeof isActive !== 'boolean') {
                return Promise.resolve({
                    success: false,
                    message: 'Statut du produit invalide.',
                    errors: {}
                });
            }

            return executeAction(
                canUpdate,

                () => productsService.changeStatus(
                    id,
                    isActive
                ),

                isActive
                    ? 'Produit activé avec succès.'
                    : 'Produit désactivé avec succès.'
            );
        },
        [
            canUpdate,
            executeAction
        ]
    );

    /* ========================================
       SUPPRESSION D'UN PRODUIT
       ======================================== */

    const deleteProduct = useCallback(
        id => executeAction(
            canDelete,

            () => productsService.deleteProduct(
                id
            ),

            'Produit supprimé avec succès.'
        ),
        [
            canDelete,
            executeAction
        ]
    );

    /* ========================================
       EXPORT DES DONNEES ET ACTIONS
       ======================================== */

    return {
        // Données
        products,
        categories,
        units,
        stats,

        // Filtres et pagination
        filters,
        page,
        limit,
        pagination,

        // Etats
        loading,
        statsLoading,
        catalogLoading,
        saving,

        // Messages
        error,
        statsError,
        catalogError,
        actionError,
        success,

        // Permissions
        canView,
        canCreate,
        canUpdate,
        canDelete,
        canManage,
        canViewStats,

        // Chargement
        loadProducts,
        loadStats,
        loadCatalogs,

        // Filtres
        updateFilters,
        resetFilters,

        // Pagination
        changePage,
        changeLimit,

        // Utilitaires
        refresh,
        clearMessages,

        // Actions CRUD
        createProduct,
        updateProduct,
        changeStatus,
        deleteProduct
    };
}

export default useProducts;
