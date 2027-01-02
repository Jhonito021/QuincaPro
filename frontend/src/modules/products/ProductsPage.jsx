
import { useState } from 'react';

import {
    Package,
    Plus,
    AlertCircle,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    LoaderCircle,
    ShieldAlert,
    RefreshCw
} from 'lucide-react';

import usePermissions
    from '../../hooks/usePermissions.js';

import {
    PERMISSIONS
} from '../../constants/permissions.js';

import useProducts
    from './hooks/useProducts.js';

import ProductStats
    from './components/ProductStats.jsx';

import ProductFilters
    from './components/ProductFilters.jsx';

import ProductTable
    from './components/ProductTable.jsx';

import ProductFormModal
    from './components/ProductFormModal.jsx';

import ProductConfirmModal, {
    PRODUCT_ACTIONS
} from './components/ProductConfirmModal.jsx';

import ProductDetailsModal
    from './components/ProductDetailsModal.jsx';

import '../../styles/Catalog.css';
import '../../styles/Products.css';

const CLOSED_MODAL = {
    type: null,
    product: null,
    action: null
};

function ProductsContent() {
    const {
        products,
        categories,
        units,
        stats,
        filters,
        pagination,
        page,
        limit,

        loading,
        statsLoading,
        catalogLoading,
        saving,

        error,
        statsError,
        catalogError,
        actionError,
        success,

        canCreate,
        canUpdate,
        canDelete,
        canViewStats,

        loadProducts,
        loadStats,
        loadCatalogs,

        updateFilters,
        resetFilters,
        changePage,
        changeLimit,
        refresh,
        clearMessages,

        createProduct,
        updateProduct,
        changeStatus,
        deleteProduct
    } = useProducts();

    const [modal, setModal] = useState({
        ...CLOSED_MODAL
    });

    const totalPages = Math.max(
        1,
        pagination.total_pages || 0
    );

    function openCreate() {
        if (!canCreate || saving) return;

        clearMessages();

        setModal({
            type: 'create',
            product: null,
            action: null
        });
    }

    function openEdit(product) {
        if (
            !canUpdate ||
            saving ||
            !product?.id
        ) {
            return;
        }

        clearMessages();

        setModal({
            type: 'edit',
            product,
            action: null
        });
    }

    function openDetails(product) {
        if (!product?.id || saving) return;

        setModal({
            type: 'details',
            product,
            action: null
        });
    }

    function openStatus(product, isActive) {
        if (
            !canUpdate ||
            saving ||
            !product?.id
        ) {
            return;
        }

        clearMessages();

        setModal({
            type: 'confirm',
            product,
            action: isActive
                ? PRODUCT_ACTIONS.ACTIVATE
                : PRODUCT_ACTIONS.DEACTIVATE
        });
    }

    function openDelete(product) {
        if (
            !canDelete ||
            saving ||
            !product?.id ||
            Number(product.stock_quantity) !== 0
        ) {
            return;
        }

        clearMessages();

        setModal({
            type: 'confirm',
            product,
            action: PRODUCT_ACTIONS.DELETE
        });
    }

    function closeModal() {
        setModal({
            ...CLOSED_MODAL
        });
    }

    async function handleFormSubmit(data) {
        if (saving) {
            return {
                success: false,
                message: 'Une opération est déjà en cours.'
            };
        }

        if (
            modal.type === 'create' &&
            canCreate
        ) {
            return createProduct(data);
        }

        if (
            modal.type === 'edit' &&
            canUpdate &&
            modal.product?.id
        ) {
            return updateProduct(
                modal.product.id,
                data
            );
        }

        return {
            success: false,
            message: 'Action non autorisée.'
        };
    }

    async function handleConfirm(action, product) {
        if (
            saving ||
            modal.type !== 'confirm' ||
            modal.action !== action ||
            modal.product?.id !== product?.id ||
            !product?.id
        ) {
            return {
                success: false,
                message: 'Action invalide.'
            };
        }

        if (
            action === PRODUCT_ACTIONS.ACTIVATE &&
            canUpdate
        ) {
            return changeStatus(
                product.id,
                true
            );
        }

        if (
            action === PRODUCT_ACTIONS.DEACTIVATE &&
            canUpdate
        ) {
            return changeStatus(
                product.id,
                false
            );
        }

        if (
            action === PRODUCT_ACTIONS.DELETE &&
            canDelete &&
            Number(product.stock_quantity) === 0
        ) {
            return deleteProduct(product.id);
        }

        return {
            success: false,
            message: 'Action non autorisée.'
        };
    }

    return (
        <main className="products-page">
            <header className="products-page-header">
                <div className="products-page-heading">
                    <div className="products-page-icon">
                        <Package size={28} />
                    </div>

                    <div>
                        <h1>Produits</h1>

                        <p>
                            Gérez les articles de votre quincaillerie.
                        </p>
                    </div>
                </div>

                {canCreate && (
                    <button
                        type="button"
                        className="catalog-primary-button"
                        disabled={
                            saving ||
                            catalogLoading ||
                            Boolean(catalogError)
                        }
                        onClick={openCreate}
                    >
                        <Plus size={20} />
                        Nouveau produit
                    </button>
                )}
            </header>

            {!modal.type && success && (
                <div
                    className="product-page-alert product-alert-success"
                    role="status"
                >
                    <CheckCircle2 size={20} />

                    <span>{success}</span>
                </div>
            )}

            {!modal.type && actionError && (
                <div
                    className="product-page-alert product-alert-error"
                    role="alert"
                >
                    <AlertCircle size={20} />

                    <span>{actionError}</span>
                </div>
            )}

            {catalogError && (
                <div
                    className="product-page-alert product-alert-error"
                    role="alert"
                >
                    <AlertCircle size={20} />

                    <span>{catalogError}</span>

                    <button
                        type="button"
                        className="catalog-retry-button"
                        disabled={catalogLoading}
                        onClick={loadCatalogs}
                    >
                        <RefreshCw size={16} />
                        Réessayer
                    </button>
                </div>
            )}

            {canViewStats && (
                <ProductStats
                    stats={stats}
                    loading={statsLoading}
                    error={statsError}
                    onRetry={loadStats}
                />
            )}

            <ProductFilters
                filters={filters}
                categories={categories}
                units={units}
                loading={loading}
                catalogLoading={catalogLoading}
                disabled={saving}
                total={pagination.total}
                limit={limit}
                onChange={updateFilters}
                onReset={resetFilters}
                onRefresh={refresh}
                onLimitChange={changeLimit}
            />

            <ProductTable
                products={products}
                loading={loading}
                saving={saving}
                error={error}
                onView={openDetails}
                onEdit={openEdit}
                onChangeStatus={openStatus}
                onDelete={openDelete}
                onRetry={loadProducts}
            />

            {!error && pagination.total > 0 && (
                <div
                    className="products-pagination"
                    aria-label="Pagination des produits"
                >
                    <span>
                        Page {page} sur {totalPages}
                    </span>

                    <div className="products-pagination-actions">
                        <button
                            type="button"
                            className="catalog-secondary-button"
                            disabled={
                                page <= 1 ||
                                loading ||
                                saving
                            }
                            onClick={() =>
                                changePage(page - 1)
                            }
                        >
                            <ChevronLeft size={18} />
                            Précédent
                        </button>

                        <button
                            type="button"
                            className="catalog-secondary-button"
                            disabled={
                                page >= totalPages ||
                                loading ||
                                saving
                            }
                            onClick={() =>
                                changePage(page + 1)
                            }
                        >
                            Suivant
                            <ChevronRight size={18} />
                        </button>
                    </div>
                </div>
            )}

            <ProductFormModal
                open={
                    modal.type === 'create' ||
                    modal.type === 'edit'
                }
                mode={
                    modal.type === 'edit'
                        ? 'edit'
                        : 'create'
                }
                product={modal.product}
                categories={categories}
                units={units}
                catalogLoading={catalogLoading}
                catalogError={catalogError}
                saving={saving}
                onClose={closeModal}
                onSubmit={handleFormSubmit}
            />

            <ProductConfirmModal
                open={modal.type === 'confirm'}
                product={modal.product}
                action={modal.action}
                saving={saving}
                onClose={closeModal}
                onConfirm={handleConfirm}
            />

            <ProductDetailsModal
                open={modal.type === 'details'}
                product={modal.product}
                onClose={closeModal}
            />
        </main>
    );
}

export default function ProductsPage() {
    const {
        can,
        user,
        loading
    } = usePermissions();

    if (loading) {
        return (
            <div className="products-page-state">
                <LoaderCircle
                    size={32}
                    className="catalog-spin"
                />

                <span>Chargement...</span>
            </div>
        );
    }

    if (!can(PERMISSIONS.PRODUCTS_VIEW)) {
        return (
            <div className="products-page-state">
                <ShieldAlert size={42} />

                <h2>Accès refusé</h2>

                <p>
                    Vous ne disposez pas des permissions nécessaires.
                </p>
            </div>
        );
    }

    return (
        <ProductsContent key={user?.id} />
    );
}
