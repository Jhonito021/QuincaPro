
import {
    useState,
    useCallback
} from 'react';

import {
    Ruler,
    Plus,
    ShieldAlert,
    LoaderCircle,
    CheckCircle2,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    X
} from 'lucide-react';

import usePermissions from '../../hooks/usePermissions.js';

import {
    PERMISSIONS
} from '../../constants/permissions.js';

import useUnits from './hooks/useUnits.js';

import UnitStats from './components/UnitStats.jsx';
import UnitFilters from './components/UnitFilters.jsx';
import UnitTable from './components/UnitTable.jsx';
import UnitFormModal from './components/UnitFormModal.jsx';

import CatalogConfirmModal, {
    CATALOG_ACTIONS,
    CATALOG_TYPES
} from '../../components/catalog/CatalogConfirmModal.jsx';

import '../../styles/Catalog.css';

const INITIAL_MODAL = {
    type: null,
    entity: null,
    action: null
};

function UnitsPageContent() {
    const {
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
    } = useUnits();

    const [modal, setModal] = useState(INITIAL_MODAL);

    const closeModal = useCallback(() => {
        setModal({ ...INITIAL_MODAL });
    }, []);

    const openModal = useCallback((
        type,
        entity = null,
        action = null
    ) => {
        if (!canManage || saving) {
            return;
        }

        clearMessages();

        setModal({
            type,
            entity,
            action
        });
    }, [canManage, saving, clearMessages]);

    const handleCreate = useCallback(() => {
        openModal('create');
    }, [openModal]);

    const handleEdit = useCallback((unit) => {
        if (!unit?.id) {
            return;
        }

        openModal('edit', unit);
    }, [openModal]);

    const handleChangeStatus = useCallback((
        unit,
        isActive
    ) => {
        if (!unit?.id) {
            return;
        }

        openModal(
            'confirm',
            unit,
            isActive
                ? CATALOG_ACTIONS.ACTIVATE
                : CATALOG_ACTIONS.DEACTIVATE
        );
    }, [openModal]);

    const handleDelete = useCallback((unit) => {
        if (!unit?.id) {
            return;
        }

        openModal(
            'confirm',
            unit,
            CATALOG_ACTIONS.DELETE
        );
    }, [openModal]);

    async function handleFormSubmit(data) {
        if (!canManage || saving) {
            return {
                success: false,
                message: 'Action non autorisée.'
            };
        }

        if (modal.type === 'create') {
            return createUnit(data);
        }

        if (modal.type === 'edit' && modal.entity?.id) {
            return updateUnit(
                modal.entity.id,
                data
            );
        }

        return {
            success: false,
            message: 'Formulaire invalide.'
        };
    }

    async function handleConfirm(action, unit) {
        if (
            !canManage ||
            saving ||
            modal.type !== 'confirm' ||
            !unit?.id ||
            unit.id !== modal.entity?.id ||
            action !== modal.action
        ) {
            return {
                success: false,
                message: 'Action non autorisée.'
            };
        }

        switch (action) {
            case CATALOG_ACTIONS.ACTIVATE:
                return changeStatus(unit.id, true);

            case CATALOG_ACTIONS.DEACTIVATE:
                return changeStatus(unit.id, false);

            case CATALOG_ACTIONS.DELETE:
                return deleteUnit(unit.id);

            default:
                return {
                    success: false,
                    message: 'Action invalide.'
                };
        }
    }

    const total = Number(pagination?.total) || 0;

    const totalPages = Math.max(
        1,
        Number(pagination?.total_pages) || 0
    );

    const currentPage = Math.min(
        totalPages,
        Math.max(1, page)
    );

    const firstResult = total > 0
        ? (currentPage - 1) * limit + 1
        : 0;

    const lastResult = Math.min(
        currentPage * limit,
        total
    );

    return (
        <div className="catalog-page">
            <header className="catalog-page-header">
                <div className="catalog-page-heading">
                    <div className="catalog-page-icon">
                        <Ruler size={28} />
                    </div>

                    <div>
                        <h1>Unités</h1>

                        <p>
                            Gestion des unités de mesure.
                        </p>
                    </div>
                </div>

                {canManage && (
                    <button
                        type="button"
                        className="catalog-primary-button"
                        disabled={saving}
                        onClick={handleCreate}
                    >
                        <Plus size={20} />
                        Nouvelle unité
                    </button>
                )}
            </header>

            {success && !modal.type && (
                <div
                    className="catalog-notification catalog-notification-success"
                    role="status"
                >
                    <CheckCircle2 size={21} />

                    <span>{success}</span>

                    <button
                        type="button"
                        aria-label="Fermer le message"
                        onClick={clearMessages}
                    >
                        <X size={18} />
                    </button>
                </div>
            )}

            {actionError && !modal.type && (
                <div
                    className="catalog-notification catalog-notification-error"
                    role="alert"
                >
                    <AlertCircle size={21} />

                    <span>{actionError}</span>

                    <button
                        type="button"
                        aria-label="Fermer le message"
                        onClick={clearMessages}
                    >
                        <X size={18} />
                    </button>
                </div>
            )}

            {canManage && (
                <UnitStats
                    stats={stats}
                    loading={statsLoading}
                    error={statsError}
                    onRetry={loadStats}
                />
            )}

            <UnitFilters
                filters={filters}
                onChange={updateFilters}
                onReset={resetFilters}
                onRefresh={refresh}
                loading={loading}
                disabled={saving}
                total={total}
                limit={limit}
                onLimitChange={changeLimit}
            />

            <UnitTable
                units={units}
                loading={loading}
                saving={saving}
                error={error}
                onEdit={handleEdit}
                onChangeStatus={handleChangeStatus}
                onDelete={handleDelete}
                onRetry={loadUnits}
            />

            {!error && (
                <nav
                    className="catalog-pagination"
                    aria-label="Pagination des unités"
                >
                    <span>
                        {firstResult}–{lastResult}
                        {' sur '}
                        {total} résultat{total !== 1 ? 's' : ''}
                    </span>

                    <div className="catalog-pagination-actions">
                        <button
                            type="button"
                            className="catalog-secondary-button"
                            disabled={
                                loading ||
                                saving ||
                                currentPage <= 1
                            }
                            onClick={() => {
                                changePage(currentPage - 1);
                            }}
                        >
                            <ChevronLeft size={18} />
                            Précédent
                        </button>

                        <span className="catalog-pagination-page">
                            {currentPage} / {totalPages}
                        </span>

                        <button
                            type="button"
                            className="catalog-secondary-button"
                            disabled={
                                loading ||
                                saving ||
                                currentPage >= totalPages
                            }
                            onClick={() => {
                                changePage(currentPage + 1);
                            }}
                        >
                            Suivant
                            <ChevronRight size={18} />
                        </button>
                    </div>
                </nav>
            )}

            <UnitFormModal
                open={
                    modal.type === 'create' ||
                    modal.type === 'edit'
                }
                mode={
                    modal.type === 'edit'
                        ? 'edit'
                        : 'create'
                }
                unit={modal.entity}
                saving={saving}
                onClose={closeModal}
                onSubmit={handleFormSubmit}
            />

            <CatalogConfirmModal
                open={modal.type === 'confirm'}
                type={CATALOG_TYPES.UNIT}
                entity={modal.entity}
                action={modal.action}
                saving={saving}
                onClose={closeModal}
                onConfirm={handleConfirm}
            />
        </div>
    );
}

export default function UnitsPage() {
    const {
        user,
        loading,
        can
    } = usePermissions();

    if (loading) {
        return (
            <div className="catalog-page-state">
                <LoaderCircle
                    size={36}
                    className="catalog-spin"
                />

                <p>Chargement des permissions...</p>
            </div>
        );
    }

    if (!can(PERMISSIONS.UNITS_VIEW)) {
        return (
            <div className="catalog-page-state">
                <ShieldAlert size={42} />

                <h2>Accès refusé</h2>

                <p>
                    Vous ne disposez pas des permissions
                    nécessaires pour accéder à cette page.
                </p>
            </div>
        );
    }

    return (
        <UnitsPageContent key={user?.id} />
    );
}

