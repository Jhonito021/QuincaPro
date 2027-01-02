
import {
    Eye,
    Package,
    Pencil,
    Trash2,
    Power,
    CloudCheck,
    CloudUpload,
    CloudAlert,
    AlertCircle,
    RefreshCw,
    LoaderCircle,
    CheckCircle2,
    CircleOff
} from 'lucide-react';

import usePermissions
    from '../../../hooks/usePermissions.js';

import {
    PERMISSIONS
} from '../../../constants/permissions.js';

const priceFormatter = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
});

const quantityFormatter = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3
});

function formatPrice(value) {
    if (
        value === null ||
        value === undefined ||
        value === ''
    ) {
        return '—';
    }

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return '—';
    }

    return `${priceFormatter.format(number)} Ar`;
}

function formatQuantity(value) {
    if (
        value === null ||
        value === undefined ||
        value === ''
    ) {
        return '—';
    }

    const number = Number(value);

    return Number.isFinite(number)
        ? quantityFormatter.format(number)
        : '—';
}

function StockStatus({ status }) {
    const statuses = {
        available: {
            label: 'Disponible',
            color: 'green'
        },
        low: {
            label: 'Stock faible',
            color: 'orange'
        },
        out: {
            label: 'Rupture',
            color: 'red'
        }
    };

    const item = statuses[status] ?? {
        label: 'Inconnu',
        color: 'neutral'
    };

    return (
        <span
            className={`
                product-stock-status
                product-stock-${item.color}
            `}
        >
            <span className="product-stock-dot" />

            {item.label}
        </span>
    );
}

function SyncStatus({ status }) {
    const statuses = {
        synced: {
            icon: CloudCheck,
            label: 'Synchronisé',
            color: 'green'
        },
        pending: {
            icon: CloudUpload,
            label: 'En attente',
            color: 'orange'
        },
        conflict: {
            icon: CloudAlert,
            label: 'Conflit',
            color: 'red'
        }
    };

    const item = statuses[status];

    if (!item) {
        return <span>—</span>;
    }

    const Icon = item.icon;

    return (
        <span
            className={`
                catalog-sync-status
                catalog-sync-${item.color}
            `}
            title={item.label}
        >
            <Icon size={16} />

            {item.label}
        </span>
    );
}

export default function ProductTable({
    products = [],
    loading = false,
    saving = false,
    error = null,
    onView,
    onEdit,
    onChangeStatus,
    onDelete,
    onRetry
}) {
    const { can, isAdmin } = usePermissions();

    const canView =
        can(PERMISSIONS.PRODUCTS_VIEW);

    const canUpdate =
        can(PERMISSIONS.PRODUCTS_UPDATE);

    const canDelete =
        can(PERMISSIONS.PRODUCTS_DELETE);

    const showActions =
        canView || canUpdate || canDelete;

    const showPurchasePrice = isAdmin;
    const showSync = isAdmin;

    if (!canView) {
        return null;
    }

    const columnCount =
        6 +
        Number(showPurchasePrice) +
        Number(showSync) +
        Number(showActions);

    return (
        <section
            className="catalog-table-card product-table-card"
            aria-label="Liste des produits"
            aria-busy={loading}
        >
            <div className="catalog-table-header">
                <div className="catalog-table-title">
                    <Package size={20} />

                    <h2>Liste des produits</h2>
                </div>

                <span className="catalog-table-count">
                    {products.length}
                    {' '}
                    produit{products.length > 1 ? 's' : ''}
                </span>
            </div>

            <div className="catalog-table-scroll">
                <table className="catalog-table product-table">
                    <thead>
                        <tr>
                            <th scope="col">
                                Produit
                            </th>

                            <th scope="col">
                                Catégorie
                            </th>

                            <th scope="col">
                                Unité
                            </th>

                            {showPurchasePrice && (
                                <th scope="col">
                                    Prix d'achat
                                </th>
                            )}

                            <th scope="col">
                                Prix de vente
                            </th>

                            <th scope="col">
                                Stock
                            </th>

                            <th scope="col">
                                Statut
                            </th>

                            {showSync && (
                                <th scope="col">
                                    Synchronisation
                                </th>
                            )}

                            {showActions && (
                                <th
                                    scope="col"
                                    className="catalog-actions-heading"
                                >
                                    Actions
                                </th>
                            )}
                        </tr>
                    </thead>

                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={columnCount}>
                                    <div className="catalog-table-state">
                                        <LoaderCircle
                                            size={28}
                                            className="catalog-spin"
                                        />

                                        <span>
                                            Chargement des produits...
                                        </span>
                                    </div>
                                </td>
                            </tr>
                        ) : error ? (
                            <tr>
                                <td colSpan={columnCount}>
                                    <div
                                        className="catalog-table-state catalog-table-error"
                                        role="alert"
                                    >
                                        <AlertCircle size={28} />

                                        <span>{error}</span>

                                        {onRetry && (
                                            <button
                                                type="button"
                                                className="catalog-retry-button"
                                                onClick={onRetry}
                                            >
                                                <RefreshCw size={16} />

                                                Réessayer
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ) : products.length === 0 ? (
                            <tr>
                                <td colSpan={columnCount}>
                                    <div className="catalog-table-state">
                                        <Package size={36} />

                                        <strong>
                                            Aucun produit trouvé
                                        </strong>

                                        <span>
                                            {can(PERMISSIONS.PRODUCTS_CREATE)
                                                ? 'Ajoutez un produit ou modifiez les filtres.'
                                                : 'Modifiez les filtres pour rechercher un produit.'}
                                        </span>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            products.map(product => {
                                const isActive =
                                    product.is_active === true;

                                const hasStock =
                                    Number(product.stock_quantity) !== 0;

                                return (
                                    <tr key={product.id}>
                                        {/* PRODUIT */}

                                        <td>
                                            <div className="catalog-entity">
                                                <div className="catalog-entity-icon">
                                                    <Package size={19} />
                                                </div>

                                                <div className="product-identity">
                                                    <strong>
                                                        {product.name}
                                                    </strong>

                                                    <span
                                                        className="product-reference"
                                                        title={product.reference}
                                                    >
                                                        {product.reference}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        {/* CATEGORIE */}

                                        <td>
                                            {product.category_name ?? '—'}
                                        </td>

                                        {/* UNITE */}

                                        <td>
                                            <span className="catalog-unit-symbol">
                                                {product.unit_symbol ??
                                                    product.unit_name ??
                                                    '—'}
                                            </span>
                                        </td>

                                        {/* PRIX D'ACHAT */}

                                        {showPurchasePrice && (
                                            <td className="product-price">
                                                {formatPrice(
                                                    product.purchase_price
                                                )}
                                            </td>
                                        )}

                                        {/* PRIX DE VENTE */}

                                        <td className="product-price product-selling-price">
                                            {formatPrice(
                                                product.selling_price
                                            )}
                                        </td>

                                        {/* STOCK */}

                                        <td>
                                            <div className="product-stock-cell">
                                                <strong>
                                                    {formatQuantity(
                                                        product.stock_quantity
                                                    )}

                                                    {' '}

                                                    {product.unit_symbol}
                                                </strong>

                                                <StockStatus
                                                    status={product.stock_status}
                                                />
                                            </div>
                                        </td>

                                        {/* STATUT */}

                                        <td>
                                            <span
                                                className={`
                                                    catalog-status
                                                    ${isActive
                                                        ? 'catalog-status-active'
                                                        : 'catalog-status-inactive'}
                                                `}
                                            >
                                                {isActive ? (
                                                    <CheckCircle2 size={15} />
                                                ) : (
                                                    <CircleOff size={15} />
                                                )}

                                                {isActive
                                                    ? 'Actif'
                                                    : 'Inactif'}
                                            </span>
                                        </td>

                                        {/* SYNCHRONISATION */}

                                        {showSync && (
                                            <td>
                                                <SyncStatus
                                                    status={product.sync_status}
                                                />
                                            </td>
                                        )}

                                        {/* ACTIONS */}

                                        {showActions && (
                                            <td>
                                                <div className="catalog-row-actions">

                                                    {/* CONSULTER */}

                                                    {canView && (
                                                        <button
                                                            type="button"
                                                            className="catalog-icon-button product-action-view"
                                                            title="Voir les détails"
                                                            aria-label={`Consulter ${product.name}`}
                                                            disabled={saving}
                                                            onClick={() =>
                                                                onView?.(product)
                                                            }
                                                        >
                                                            <Eye size={17} />
                                                        </button>
                                                    )}

                                                    {canUpdate && (
                                                        <>
                                                            {/* MODIFIER */}

                                                            <button
                                                                type="button"
                                                                className="catalog-icon-button catalog-action-edit"
                                                                title="Modifier"
                                                                aria-label={`Modifier ${product.name}`}
                                                                disabled={saving}
                                                                onClick={() =>
                                                                    onEdit?.(product)
                                                                }
                                                            >
                                                                <Pencil size={17} />
                                                            </button>

                                                            {/* ACTIVER / DESACTIVER */}

                                                            <button
                                                                type="button"
                                                                className={`
                                                                    catalog-icon-button
                                                                    ${isActive
                                                                        ? 'catalog-action-deactivate'
                                                                        : 'catalog-action-activate'}
                                                                `}
                                                                title={
                                                                    isActive
                                                                        ? 'Désactiver'
                                                                        : 'Activer'
                                                                }
                                                                aria-label={`${isActive
                                                                    ? 'Désactiver'
                                                                    : 'Activer'} ${product.name}`}
                                                                disabled={saving}
                                                                onClick={() =>
                                                                    onChangeStatus?.(
                                                                        product,
                                                                        !isActive
                                                                    )
                                                                }
                                                            >
                                                                <Power size={17} />
                                                            </button>
                                                        </>
                                                    )}

                                                    {/* SUPPRIMER */}

                                                    {canDelete && (
                                                        <button
                                                            type="button"
                                                            className="catalog-icon-button catalog-action-delete"
                                                            title={
                                                                hasStock
                                                                    ? 'Suppression impossible : stock non nul'
                                                                    : 'Supprimer'
                                                            }
                                                            aria-label={`Supprimer ${product.name}`}
                                                            disabled={
                                                                saving ||
                                                                hasStock
                                                            }
                                                            onClick={() =>
                                                                onDelete?.(product)
                                                            }
                                                        >
                                                            <Trash2 size={17} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
