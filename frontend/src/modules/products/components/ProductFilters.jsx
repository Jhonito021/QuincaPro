
import {
    Search,
    SlidersHorizontal,
    RefreshCw,
    RotateCcw
} from 'lucide-react';

const numberFormatter = new Intl.NumberFormat('fr-FR');

export default function ProductFilters({
    filters = {},
    categories = [],
    units = [],
    loading = false,
    catalogLoading = false,
    disabled = false,
    total = 0,
    limit = 20,
    onChange,
    onReset,
    onRefresh,
    onLimitChange
}) {
    const search = filters.search ?? '';
    const status = filters.status ?? 'all';
    const stock = filters.stock ?? 'all';
    const categoryId = filters.category_id ?? '';
    const unitId = filters.unit_id ?? '';

    const hasFilters = Boolean(
        search ||
        status !== 'all' ||
        stock !== 'all' ||
        categoryId ||
        unitId
    );

    const selectedCategoryExists =
        categories.some(
            category => category.id === categoryId
        );

    const selectedUnitExists =
        units.some(
            unit => unit.id === unitId
        );

    function change(field, value) {
        if (!disabled) {
            onChange?.({
                [field]: value
            });
        }
    }

    return (
        <section
            className="catalog-filters product-filters"
            aria-label="Filtres des produits"
        >
            <div className="catalog-filters-header">
                <div className="catalog-filters-title">
                    <SlidersHorizontal size={18} />
                    <span>Recherche et filtres</span>
                </div>

                <div className="catalog-filters-actions">
                    <button
                        type="button"
                        className="catalog-secondary-button"
                        disabled={disabled || !hasFilters}
                        onClick={onReset}
                    >
                        <RotateCcw size={16} />
                        Réinitialiser
                    </button>

                    <button
                        type="button"
                        className="catalog-secondary-button"
                        disabled={disabled || loading || catalogLoading}
                        onClick={onRefresh}
                    >
                        <RefreshCw
                            size={16}
                            className={
                                loading || catalogLoading
                                    ? 'catalog-spin'
                                    : ''
                            }
                        />
                        Actualiser
                    </button>
                </div>
            </div>

            <div className="catalog-filters-grid product-filters-grid">
                <label className="catalog-filter-field product-search-field">
                    <span>Rechercher</span>

                    <div className="catalog-search-input">
                        <Search size={18} />

                        <input
                            type="search"
                            value={search}
                            maxLength={150}
                            placeholder="Désignation, référence..."
                            disabled={disabled}
                            onChange={event =>
                                change('search', event.target.value)
                            }
                        />
                    </div>
                </label>

                <label className="catalog-filter-field">
                    <span>Catégorie</span>

                    <select
                        value={categoryId}
                        disabled={disabled || catalogLoading}
                        onChange={event =>
                            change('category_id', event.target.value)
                        }
                    >
                        <option value="">
                            Toutes les catégories
                        </option>

                        {categoryId && !selectedCategoryExists && (
                            <option value={categoryId}>
                                Catégorie sélectionnée
                            </option>
                        )}

                        {categories.map(category => (
                            <option
                                key={category.id}
                                value={category.id}
                            >
                                {category.name}
                                {category.is_active === false
                                    ? ' (inactive)'
                                    : ''}
                            </option>
                        ))}
                    </select>
                </label>

                <label className="catalog-filter-field">
                    <span>Unité</span>

                    <select
                        value={unitId}
                        disabled={disabled || catalogLoading}
                        onChange={event =>
                            change('unit_id', event.target.value)
                        }
                    >
                        <option value="">
                            Toutes les unités
                        </option>

                        {unitId && !selectedUnitExists && (
                            <option value={unitId}>
                                Unité sélectionnée
                            </option>
                        )}

                        {units.map(unit => (
                            <option
                                key={unit.id}
                                value={unit.id}
                            >
                                {unit.name} ({unit.symbol})
                                {unit.is_active === false
                                    ? ' - inactive'
                                    : ''}
                            </option>
                        ))}
                    </select>
                </label>

                <label className="catalog-filter-field">
                    <span>Statut</span>

                    <select
                        value={status}
                        disabled={disabled}
                        onChange={event =>
                            change('status', event.target.value)
                        }
                    >
                        <option value="all">Tous les statuts</option>
                        <option value="active">Actifs</option>
                        <option value="inactive">Inactifs</option>
                    </select>
                </label>

                <label className="catalog-filter-field">
                    <span>Niveau de stock</span>

                    <select
                        value={stock}
                        disabled={disabled}
                        onChange={event =>
                            change('stock', event.target.value)
                        }
                    >
                        <option value="all">Tous les niveaux</option>
                        <option value="available">Disponible</option>
                        <option value="low">Stock faible</option>
                        <option value="out">Rupture de stock</option>
                    </select>
                </label>
            </div>

            <div className="catalog-filters-footer">
                <span aria-live="polite">
                    {numberFormatter.format(total)}
                    {' '}
                    produit{total > 1 ? 's' : ''}
                    {' '}
                    trouvé{total > 1 ? 's' : ''}
                </span>

                <label className="product-limit-field">
                    <span>Afficher</span>

                    <select
                        value={limit}
                        disabled={disabled}
                        onChange={event =>
                            onLimitChange?.(
                                Number(event.target.value)
                            )
                        }
                    >
                        {[10, 20, 50, 100].map(value => (
                            <option key={value} value={value}>
                                {value}
                            </option>
                        ))}
                    </select>

                    <span>par page</span>
                </label>
            </div>
        </section>
    );
}
