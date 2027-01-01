
import {
    Users,
    UserCheck,
    UserX,
    ShieldCheck,
    ShoppingCart,
    AlertCircle,
    RefreshCw
} from 'lucide-react';

const numberFormatter = new Intl.NumberFormat('fr-FR');

export default function UserStats({
    stats = {},
    loading = false,
    error = null,
    onRetry
}) {
    const cards = [
        {
            key: 'total',
            label: 'Total utilisateurs',
            value: stats.total,
            icon: Users,
            color: 'purple'
        },
        {
            key: 'active',
            label: 'Comptes actifs',
            value: stats.active,
            icon: UserCheck,
            color: 'green'
        },
        {
            key: 'inactive',
            label: 'Comptes inactifs',
            value: stats.inactive,
            icon: UserX,
            color: 'red'
        },
        {
            key: 'admins',
            label: 'Administrateurs',
            value: stats.admins,
            icon: ShieldCheck,
            color: 'purple'
        },
        {
            key: 'cashiers',
            label: 'Caissiers',
            value: stats.cashiers,
            icon: ShoppingCart,
            color: 'blue'
        }
    ];

    return (
        <section
            className="user-stats"
            aria-label="Statistiques des utilisateurs"
            aria-busy={loading}
        >
            {error && (
                <div
                    className="user-stats-error"
                    role="alert"
                >
                    <AlertCircle
                        size={18}
                        aria-hidden="true"
                    />

                    <span>{error}</span>

                    {onRetry && (
                        <button
                            type="button"
                            onClick={onRetry}
                            disabled={loading}
                        >
                            <RefreshCw
                                size={15}
                                aria-hidden="true"
                            />

                            Réessayer
                        </button>
                    )}
                </div>
            )}

            <div className="user-stats-grid">
                {cards.map(card => {
                    const Icon = card.icon;

                    const value = Number(card.value);

                    return (
                        <article
                            key={card.key}
                            className={
                                `user-stat-card user-stat-${card.color}`
                            }
                        >
                            <div className="user-stat-icon">
                                <Icon
                                    size={23}
                                    strokeWidth={1.9}
                                    aria-hidden="true"
                                />
                            </div>

                            <div className="user-stat-content">
                                <span className="user-stat-label">
                                    {card.label}
                                </span>

                                {loading ? (
                                    <div
                                        className="user-stat-skeleton"
                                        aria-label="Chargement"
                                    />
                                ) : (
                                    <strong className="user-stat-value">
                                        {
                                            error ||
                                            card.value == null ||
                                            !Number.isFinite(value)
                                                ? '—'
                                                : numberFormatter.format(value)
                                        }
                                    </strong>
                                )}
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
