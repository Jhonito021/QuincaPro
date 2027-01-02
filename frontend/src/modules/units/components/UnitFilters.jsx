
import {
    Search,
    ListFilter,
    RotateCcw,
    RefreshCw
} from 'lucide-react';

export default function UnitFilters({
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
    const hasFilters =
        Boolean(filters.search?.trim()) ||
        (filters.status ?? 'all') !== 'all';

    return (
        <section
            className="catalog-filters"
            aria-label="Filtres des unités"
        >
            <div className="catalog-filters-header">
                <div className="catalog-filters-title">
                    <ListFilter size={20} />
                    <h3>Filtres</h3>
                </div>

                <div className="catalog-filters-actions">
                    <button
                        type="button"
                        className="catalog-secondary-button"
                        onClick={onReset}
                        disabled={disabled || !hasFilters}
                    >
                        <RotateCcw size={16} />
                        Réinitialiser
                    </button>

                    <button
                        type="button"
                        className="catalog-secondary-button"
                        onClick={onRefresh}
                        disabled={disabled || loading}
                    >
                        <RefreshCw
                            size={16}
                            className={loading ? 'catalog-spin' : ''}
                        />

                        Actualiser
                    </button>
                </div>
            </div>

            <div className="catalog-filters-grid">
                <div className="catalog-filter-field">
                    <label htmlFor="unit-search">
                        Recherche
                    </label>

                    <div className="catalog-search-input">
                        <Search size={18} aria-hidden="true" />

                        <input
                            id="unit-search"
                            type="search"
                            placeholder="Rechercher un nom ou un symbole..."
                            value={filters.search ?? ''}
                            maxLength={150}
                            autoComplete="off"
                            disabled={disabled}
                            onChange={event => {
                                onChange?.({
                                    search: event.target.value
                                });
                            }}
                        />
                    </div>
                </div>

                <div className="catalog-filter-field">
                    <label htmlFor="unit-status">
                        Statut
                    </label>

                    <select
                        id="unit-status"
                        value={filters.status ?? 'all'}
                        disabled={disabled}
                        onChange={event => {
                            onChange?.({
                                status: event.target.value
                            });
                        }}
                    >
                        <option value="all">
                            Tous les statuts
                        </option>

                        <option value="active">
                            Actives
                        </option>

                        <option value="inactive">
                            Inactives
                        </option>
                    </select>
                </div>

                <div className="catalog-filter-field">
                    <label htmlFor="unit-limit">
                        Par page
                    </label>

                    <select
                        id="unit-limit"
                        value={limit}
                        disabled={disabled}
                        onChange={event => {
                            onLimitChange?.(
                                Number(event.target.value)
                            );
                        }}
                    >
                        {[10, 20, 50, 100].map(value => (
                            <option key={value} value={value}>
                                {value}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div
                className="catalog-filters-footer"
                aria-live="polite"
            >
                {loading ? (
                    <span>Chargement des unités...</span>
                ) : (
                    <span>
                        {Number(total).toLocaleString('fr-FR')}
                        {' '}
                        unité{Number(total) !== 1 ? 's' : ''}
                        {' '}
                        trouvée{Number(total) !== 1 ? 's' : ''}
                    </span>
                )}
            </div>
        </section>
    );
}
