
import {
    Package,
    CheckCircle2,
    AlertTriangle,
    PackageX,
    AlertCircle,
    RefreshCw
} from 'lucide-react';

import usePermissions
    from '../../../hooks/usePermissions.js';

import {
    PERMISSIONS
} from '../../../constants/permissions.js';

const numberFormatter = new Intl.NumberFormat('fr-FR');

export default function ProductStats({
    stats = {},
    loading = false,
    error = null,
    onRetry
}) {
    const { can } = usePermissions();

    if (!can(PERMISSIONS.PRODUCTS_UPDATE)) {
        return null;
    }

    const items = [
        {
            key: 'total',
            label: 'Total produits',
            value: stats.total ?? 0,
            icon: Package,
            color: 'purple'
        },
        {
            key: 'active',
            label: 'Produits actifs',
            value: stats.active ?? 0,
            icon: CheckCircle2,
            color: 'green'
        },
        {
            key: 'low_stock',
            label: 'Stock faible',
            value: stats.low_stock ?? 0,
            icon: AlertTriangle,
            color: 'orange'
        },
        {
            key: 'out_of_stock',
            label: 'Rupture de stock',
            value: stats.out_of_stock ?? 0,
            icon: PackageX,
            color: 'red'
        }
    ];

    if (error && !loading) {
        return (
            <div
                className="catalog-stats-error"
                role="alert"
            >
                <AlertCircle size={20} />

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
        );
    }

    return (
        <section
            className="catalog-stats product-stats"
            aria-label="Statistiques des produits"
            aria-busy={loading}
        >
            {items.map(item => {
                const Icon = item.icon;

                return (
                    <article
                        key={item.key}
                        className={`
                            catalog-stat-card
                            catalog-stat-${item.color}
                        `}
                    >
                        <div className="catalog-stat-icon">
                            <Icon size={24} />
                        </div>

                        <div className="catalog-stat-content">
                            <span className="catalog-stat-label">
                                {item.label}
                            </span>

                            {loading ? (
                                <div
                                    className="catalog-stat-skeleton"
                                    aria-label="Chargement"
                                />
                            ) : (
                                <strong className="catalog-stat-value">
                                    {numberFormatter.format(item.value)}
                                </strong>
                            )}
                        </div>
                    </article>
                );
            })}
        </section>
    );
}
