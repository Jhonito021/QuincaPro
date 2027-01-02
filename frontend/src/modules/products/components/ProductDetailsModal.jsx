
import {
    useEffect,
    useRef
} from 'react';

import {
    Package,
    X,
    CheckCircle2,
    CircleOff,
    CloudCheck,
    CloudUpload,
    CloudAlert
} from 'lucide-react';

import usePermissions
    from '../../../hooks/usePermissions.js';

import {
    PERMISSIONS
} from '../../../constants/permissions.js';

const priceFormatter = new Intl.NumberFormat(
    'fr-FR',
    {
        maximumFractionDigits: 2
    }
);

const quantityFormatter = new Intl.NumberFormat(
    'fr-FR',
    {
        maximumFractionDigits: 3
    }
);

const dateFormatter = new Intl.DateTimeFormat(
    'fr-FR',
    {
        dateStyle: 'short',
        timeStyle: 'short',
        timeZone: 'Indian/Antananarivo'
    }
);

function formatPrice(value) {
    if (
        value === null ||
        value === undefined ||
        value === ''
    ) {
        return '—';
    }

    const number = Number(value);

    return Number.isFinite(number)
        ? `${priceFormatter.format(number)} Ar`
        : '—';
}

function formatQuantity(value, symbol = '') {
    if (
        value === null ||
        value === undefined ||
        value === ''
    ) {
        return '—';
    }

    const number = Number(value);

    return Number.isFinite(number)
        ? `${quantityFormatter.format(number)} ${symbol}`.trim()
        : '—';
}

function formatDate(value) {
    if (!value) return '—';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? '—'
        : dateFormatter.format(date);
}

function calculateMargin(product) {
    if (
        product.purchase_price === undefined ||
        product.purchase_price === null ||
        product.purchase_price === ''
    ) {
        return null;
    }

    function toCents(value) {
        const raw = String(value);

        if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) {
            return null;
        }

        const [integer, fraction = ''] =
            raw.split('.');

        return (
            BigInt(integer) * 100n +
            BigInt(fraction.padEnd(2, '0'))
        );
    }

    const purchase = toCents(
        product.purchase_price
    );

    const selling = toCents(
        product.selling_price
    );

    if (purchase === null || selling === null) {
        return null;
    }

    return Number(selling - purchase) / 100;
}

function DetailItem({
    label,
    value,
    className = ''
}) {
    return (
        <div
            className={`product-detail-item ${className}`}
        >
            <span>{label}</span>
            <strong>{value ?? '—'}</strong>
        </div>
    );
}

const STOCK_LABELS = {
    available: 'Disponible',
    low: 'Stock faible',
    out: 'Rupture de stock'
};

const SYNC_CONFIG = {
    synced: {
        label: 'Synchronisé',
        icon: CloudCheck,
        color: 'green'
    },
    pending: {
        label: 'En attente',
        icon: CloudUpload,
        color: 'orange'
    },
    conflict: {
        label: 'Conflit',
        icon: CloudAlert,
        color: 'red'
    }
};

export default function ProductDetailsModal({
    open = false,
    product = null,
    onClose
}) {
    const { can, isAdmin } = usePermissions();

    const dialogRef = useRef(null);

    const visible =
        open &&
        Boolean(product?.id) &&
        can(PERMISSIONS.PRODUCTS_VIEW);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) return;

        const previousFocus =
            document.activeElement;

        if (visible && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog.open) {
                dialog.close();
            }

            if (previousFocus?.isConnected) {
                previousFocus.focus();
            }
        };
    }, [visible]);

    if (!visible) return null;

    const isActive =
        product.is_active === true;

    const margin = isAdmin
        ? calculateMargin(product)
        : null;

    const sync = SYNC_CONFIG[
        product.sync_status
    ];

    const SyncIcon = sync?.icon;

    const stockClass = [
        'available',
        'low',
        'out'
    ].includes(product.stock_status)
        ? product.stock_status
        : 'unknown';

    return (
        <dialog
            ref={dialogRef}
            className="catalog-modal product-details-modal"
            aria-labelledby="product-details-title"
            onCancel={event => {
                event.preventDefault();
                onClose?.();
            }}
        >
            <div className="catalog-modal-form">
                <header className="catalog-modal-header">
                    <div className="catalog-modal-heading">
                        <div className="catalog-modal-icon">
                            <Package size={25} />
                        </div>

                        <div>
                            <h2 id="product-details-title">
                                {product.name}
                            </h2>

                            <p>Fiche détaillée du produit</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="catalog-modal-close"
                        aria-label="Fermer"
                        onClick={onClose}
                    >
                        <X size={22} />
                    </button>
                </header>

                <div className="catalog-modal-body">
                    <div className="product-details-identity">
                        <div>
                            <span>Référence</span>

                            <strong>
                                {product.reference}
                            </strong>
                        </div>

                        <span
                            className={`
                                catalog-status
                                ${isActive
                                    ? 'catalog-status-active'
                                    : 'catalog-status-inactive'}
                            `}
                        >
                            {isActive ? (
                                <CheckCircle2 size={16} />
                            ) : (
                                <CircleOff size={16} />
                            )}

                            {isActive ? 'Actif' : 'Inactif'}
                        </span>
                    </div>

                    <div className="product-details-grid">
                        <DetailItem
                            label="Catégorie"
                            value={product.category_name}
                        />

                        <DetailItem
                            label="Unité"
                            value={product.unit_name}
                        />

                        {isAdmin && (
                            <DetailItem
                                label="Prix d’achat"
                                value={formatPrice(
                                    product.purchase_price
                                )}
                            />
                        )}

                        <DetailItem
                            label="Prix de vente"
                            value={formatPrice(
                                product.selling_price
                            )}
                        />

                        <DetailItem
                            label="Stock actuel"
                            value={formatQuantity(
                                product.stock_quantity,
                                product.unit_symbol
                            )}
                        />

                        <DetailItem
                            label="Seuil d’alerte"
                            value={formatQuantity(
                                product.alert_threshold,
                                product.unit_symbol
                            )}
                        />

                        <DetailItem
                            label="Niveau de stock"
                            value={
                                STOCK_LABELS[product.stock_status] ||
                                'Inconnu'
                            }
                            className={`product-detail-stock-${stockClass}`}
                        />

                        {isAdmin && (
                            <DetailItem
                                label="Marge unitaire brute estimée"
                                value={formatPrice(margin)}
                                className={
                                    margin === null
                                        ? ''
                                        : margin < 0
                                            ? 'product-margin-negative'
                                            : 'product-margin-positive'
                                }
                            />
                        )}

                        <DetailItem
                            label="Date de création"
                            value={formatDate(
                                product.created_at
                            )}
                        />

                        <DetailItem
                            label="Dernière modification"
                            value={formatDate(
                                product.updated_at
                            )}
                        />
                    </div>

                    {isAdmin && (
                        <div className="product-details-sync">
                            <div>
                                <span>Synchronisation</span>

                                {sync ? (
                                    <strong
                                        className={`
                                            catalog-sync-status
                                            catalog-sync-${sync.color}
                                        `}
                                    >
                                        <SyncIcon size={18} />

                                        {sync.label}
                                    </strong>
                                ) : (
                                    <strong>Inconnue</strong>
                                )}
                            </div>

                            <div>
                                <span>Dernière synchronisation</span>

                                <strong>
                                    {formatDate(
                                        product.synced_at
                                    )}
                                </strong>
                            </div>
                        </div>
                    )}
                </div>

                <footer className="catalog-modal-footer">
                    <button
                        type="button"
                        className="catalog-secondary-button"
                        onClick={onClose}
                    >
                        Fermer
                    </button>
                </footer>
            </div>
        </dialog>
    );
}
