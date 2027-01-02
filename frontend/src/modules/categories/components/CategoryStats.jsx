
import {
    Layers,
    CheckCircle2,
    CircleOff,
    AlertCircle,
    RefreshCw
} from 'lucide-react';

export default function CategoryStats({
    stats = {},
    loading = false,
    error = null,
    onRetry
}) {
    const cards = [
        {
            key: 'total',
            label: 'Total catégories',
            value: stats.total ?? 0,
            icon: Layers,
            color: 'purple'
        },
        {
            key: 'active',
            label: 'Catégories actives',
            value: stats.active ?? 0,
            icon: CheckCircle2,
            color: 'green'
        },
        {
            key: 'inactive',
            label: 'Catégories inactives',
            value: stats.inactive ?? 0,
            icon: CircleOff,
            color: 'orange'
        }
    ];

    if (error && !loading) {
        return (
            <div className="catalog-stats-error" role="alert">
                <AlertCircle size={22} />

                <div>
                    <strong>Statistiques indisponibles</strong>
                    <p>{error}</p>
                </div>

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
            className="catalog-stats"
            aria-label="Statistiques des catégories"
            aria-busy={loading}
        >
            {cards.map(card => {
                const Icon = card.icon;

                return (
                    <article
                        key={card.key}
                        className={`catalog-stat-card catalog-stat-${card.color}`}
                    >
                        <div className="catalog-stat-icon">
                            <Icon size={24} aria-hidden="true" />
                        </div>

                        <div className="catalog-stat-content">
                            <span className="catalog-stat-label">
                                {card.label}
                            </span>

                            {loading ? (
                                <div
                                    className="catalog-stat-skeleton"
                                    aria-label="Chargement"
                                />
                            ) : (
                                <strong className="catalog-stat-value">
                                    {Number(card.value).toLocaleString('fr-FR')}
                                </strong>
                            )}
                        </div>
                    </article>
                );
            })}
        </section>
    );
}
