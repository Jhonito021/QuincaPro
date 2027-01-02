
import {
    Ruler,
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

import usePermissions from '../../../hooks/usePermissions.js';

import {
    PERMISSIONS
} from '../../../constants/permissions.js';

function SyncStatus({ status }) {
    const configurations = {
        synced: {
            icon: CloudCheck,
            label: 'Synchronisée',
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

    const config = configurations[status];

    if (!config) {
        return (
            <span className="catalog-sync-status">
                Non renseignée
            </span>
        );
    }

    const Icon = config.icon;

    return (
        <span
            className={`catalog-sync-status catalog-sync-${config.color}`}
            title={config.label}
        >
            <Icon size={16} aria-hidden="true" />
            {config.label}
        </span>
    );
}

export default function UnitTable({
    units = [],
    loading = false,
    saving = false,
    error = null,
    onEdit,
    onChangeStatus,
    onDelete,
    onRetry
}) {
    const { can } = usePermissions();

    const canView = can(PERMISSIONS.UNITS_VIEW);
    const canManage = can(PERMISSIONS.UNITS_MANAGE);

    if (!canView) {
        return null;
    }

    const columnCount = canManage ? 5 : 4;

    return (
        <section
            className="catalog-table-card"
            aria-label="Liste des unités"
            aria-busy={loading}
        >
            <div className="catalog-table-header">
                <div className="catalog-table-title">
                    <Ruler size={21} />
                    <h3>Liste des unités</h3>
                </div>

                <span className="catalog-table-count">
                    {units.length}
                    {' '}
                    unité{units.length !== 1 ? 's' : ''}
                </span>
            </div>

            <div className="catalog-table-scroll">
                <table className="catalog-table">
                    <thead>
                        <tr>
                            <th scope="col">Nom</th>
                            <th scope="col">Symbole</th>
                            <th scope="col">Statut</th>
                            <th scope="col">Synchronisation</th>

                            {canManage && (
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
                                            size={30}
                                            className="catalog-spin"
                                        />

                                        <strong>Chargement...</strong>

                                        <p>
                                            Récupération des unités.
                                        </p>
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
                                        <AlertCircle size={30} />

                                        <strong>
                                            Impossible de charger les unités
                                        </strong>

                                        <p>{error}</p>

                                        {onRetry && (
                                            <button
                                                type="button"
                                                className="catalog-secondary-button"
                                                onClick={onRetry}
                                            >
                                                <RefreshCw size={16} />
                                                Réessayer
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ) : units.length === 0 ? (
                            <tr>
                                <td colSpan={columnCount}>
                                    <div className="catalog-table-state">
                                        <Ruler size={36} />

                                        <strong>
                                            Aucune unité trouvée
                                        </strong>

                                        <p>
                                            Créez une unité ou modifiez vos filtres.
                                        </p>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            units.map(unit => {
                                const isActive =
                                    unit.is_active === true;

                                return (
                                    <tr key={unit.id}>
                                        <td>
                                            <div className="catalog-entity">
                                                <div className="catalog-entity-icon">
                                                    <Ruler size={19} />
                                                </div>

                                                <strong>
                                                    {unit.name}
                                                </strong>
                                            </div>
                                        </td>

                                        <td>
                                            <span className="catalog-unit-symbol">
                                                {unit.symbol}
                                            </span>
                                        </td>

                                        <td>
                                            <span
                                                className={
                                                    isActive
                                                        ? 'catalog-status catalog-status-active'
                                                        : 'catalog-status catalog-status-inactive'
                                                }
                                            >
                                                {isActive ? (
                                                    <CheckCircle2 size={14} />
                                                ) : (
                                                    <CircleOff size={14} />
                                                )}

                                                {isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>

                                        <td>
                                            <SyncStatus
                                                status={unit.sync_status}
                                            />
                                        </td>

                                        {canManage && (
                                            <td>
                                                <div className="catalog-row-actions">
                                                    <button
                                                        type="button"
                                                        className="catalog-icon-button catalog-action-edit"
                                                        title="Modifier"
                                                        aria-label={`Modifier ${unit.name}`}
                                                        disabled={saving || !onEdit}
                                                        onClick={() => {
                                                            onEdit?.(unit);
                                                        }}
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className={
                                                            isActive
                                                                ? 'catalog-icon-button catalog-action-deactivate'
                                                                : 'catalog-icon-button catalog-action-activate'
                                                        }
                                                        title={
                                                            isActive
                                                                ? 'Désactiver'
                                                                : 'Activer'
                                                        }
                                                        aria-label={
                                                            `${isActive ? 'Désactiver' : 'Activer'} ${unit.name}`
                                                        }
                                                        disabled={saving || !onChangeStatus}
                                                        onClick={() => {
                                                            onChangeStatus?.(
                                                                unit,
                                                                !isActive
                                                            );
                                                        }}
                                                    >
                                                        <Power size={17} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="catalog-icon-button catalog-action-delete"
                                                        title="Supprimer"
                                                        aria-label={`Supprimer ${unit.name}`}
                                                        disabled={saving || !onDelete}
                                                        onClick={() => {
                                                            onDelete?.(unit);
                                                        }}
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>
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
