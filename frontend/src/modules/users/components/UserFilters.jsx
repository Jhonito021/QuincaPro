
import {
    Search,
    X,
    RefreshCw,
    RotateCcw,
    SlidersHorizontal
} from 'lucide-react';

import {
    getAvailableRoles
} from '../../../constants/roles.js';

export default function UserFilters({
    filters = {},
    onChange,
    onReset,
    onRefresh,

    loading = false,
    disabled = false,

    total = 0,
    limit = 20,
    onLimitChange
}) {
    const roles = getAvailableRoles();

    const search = filters.search ?? '';
    const role = filters.role ?? '';
    const status = filters.status ?? 'all';

    const hasFilters = Boolean(
        search ||
        role ||
        status !== 'all'
    );

    return (
        <section
            className="user-filters"
            aria-label="Filtres des utilisateurs"
        >
            <div className="user-filters-header">
                <div className="user-filters-title">
                    <SlidersHorizontal
                        size={18}
                        aria-hidden="true"
                    />

                    <h3>Recherche et filtres</h3>
                </div>

                <button
                    type="button"
                    className="user-filter-button"
                    onClick={onRefresh}
                    disabled={
                        disabled ||
                        loading ||
                        !onRefresh
                    }
                >
                    <RefreshCw
                        size={16}
                        aria-hidden="true"
                        className={
                            loading
                                ? 'user-filter-spinning'
                                : ''
                        }
                    />

                    <span>Actualiser</span>
                </button>
            </div>

            <div className="user-filters-grid">
                <div className="user-filter-field user-filter-search">
                    <label htmlFor="users-search">
                        Rechercher
                    </label>

                    <div className="user-search-input">
                        <Search
                            size={18}
                            aria-hidden="true"
                        />

                        <input
                            id="users-search"
                            type="search"
                            placeholder="Nom ou identifiant..."
                            value={search}
                            maxLength={150}
                            autoComplete="off"
                            disabled={disabled}
                            onChange={event =>
                                onChange?.({
                                    search: event.target.value
                                })
                            }
                        />

                        {search && (
                            <button
                                type="button"
                                className="user-search-clear"
                                title="Effacer la recherche"
                                aria-label="Effacer la recherche"
                                disabled={disabled}
                                onClick={() =>
                                    onChange?.({
                                        search: ''
                                    })
                                }
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>
                </div>

                <div className="user-filter-field">
                    <label htmlFor="users-role">
                        Rôle
                    </label>

                    <select
                        id="users-role"
                        value={role}
                        disabled={disabled}
                        onChange={event =>
                            onChange?.({
                                role: event.target.value
                            })
                        }
                    >
                        <option value="">
                            Tous les rôles
                        </option>

                        {roles.map(item => (
                            <option
                                key={item.value}
                                value={item.value}
                            >
                                {item.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="user-filter-field">
                    <label htmlFor="users-status">
                        Statut
                    </label>

                    <select
                        id="users-status"
                        value={status}
                        disabled={disabled}
                        onChange={event =>
                            onChange?.({
                                status: event.target.value
                            })
                        }
                    >
                        <option value="all">
                            Tous les statuts
                        </option>

                        <option value="active">
                            Actifs
                        </option>

                        <option value="inactive">
                            Inactifs
                        </option>
                    </select>
                </div>

                <div className="user-filter-reset">
                    <button
                        type="button"
                        className="user-filter-button"
                        onClick={onReset}
                        disabled={
                            disabled ||
                            !hasFilters ||
                            !onReset
                        }
                    >
                        <RotateCcw
                            size={16}
                            aria-hidden="true"
                        />

                        Réinitialiser
                    </button>
                </div>
            </div>

            <div className="user-filters-footer">
                <span
                    className="user-filter-results"
                    aria-live="polite"
                >
                    {loading
                        ? 'Chargement...'
                        : `${total} utilisateur${total > 1 ? 's' : ''} trouvé${total > 1 ? 's' : ''}`
                    }
                </span>

                <div className="user-filter-limit">
                    <label htmlFor="users-limit">
                        Afficher
                    </label>

                    <select
                        id="users-limit"
                        value={limit}
                        disabled={disabled}
                        onChange={event =>
                            onLimitChange?.(
                                Number(event.target.value)
                            )
                        }
                    >
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                    </select>

                    <span>par page</span>
                </div>
            </div>
        </section>
    );
}
