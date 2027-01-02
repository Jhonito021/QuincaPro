
import {
    useState,
    useEffect,
    useRef
} from 'react';

import {
    Power,
    Trash2,
    X,
    AlertTriangle,
    AlertCircle,
    LoaderCircle
} from 'lucide-react';

import usePermissions from '../../hooks/usePermissions.js';

import {
    PERMISSIONS
} from '../../constants/permissions.js';

export const CATALOG_ACTIONS = Object.freeze({
    ACTIVATE: 'activate',
    DEACTIVATE: 'deactivate',
    DELETE: 'delete'
});

export const CATALOG_TYPES = Object.freeze({
    CATEGORY: 'category',
    UNIT: 'unit'
});

const TYPE_CONFIG = {
    category: {
        label: 'catégorie',
        permission: PERMISSIONS.CATEGORIES_MANAGE
    },
    unit: {
        label: 'unité',
        permission: PERMISSIONS.UNITS_MANAGE
    }
};

export default function CatalogConfirmModal({
    open = false,
    type = CATALOG_TYPES.CATEGORY,
    entity = null,
    action = null,
    saving = false,
    onClose,
    onConfirm
}) {
    const { can } = usePermissions();

    const config = Object.hasOwn(TYPE_CONFIG, type)
        ? TYPE_CONFIG[type]
        : null;

    const canManage =
        Boolean(config) &&
        can(config.permission);

    const validAction = Object.values(
        CATALOG_ACTIONS
    ).includes(action);

    const isDelete = action === CATALOG_ACTIONS.DELETE;

    const isActivate =
        action === CATALOG_ACTIONS.ACTIVATE;

    const isDeactivate =
        action === CATALOG_ACTIONS.DEACTIVATE;

    const isCompatible =
        isDelete ||
        (isActivate && entity?.is_active === false) ||
        (isDeactivate && entity?.is_active === true);

    const visible =
        open &&
        canManage &&
        validAction &&
        isCompatible &&
        Boolean(entity?.id);

    const dialogRef = useRef(null);
    const submittingRef = useRef(false);

    const [confirmation, setConfirmation] = useState('');
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const busy = saving || submitting;

    const confirmationValid =
        !isDelete ||
        (
            Boolean(entity?.name) &&
            confirmation === entity.name
        );

    const label = config?.label || 'élément';

    const entityLabel =
        type === CATALOG_TYPES.UNIT
            ? 'l’unité'
            : 'la catégorie';

    const actionLabel = isDelete
        ? 'Supprimer'
        : isActivate
            ? 'Activer'
            : 'Désactiver';

    const title = `${actionLabel} ${entityLabel}`;

    const Icon = isDelete ? Trash2 : Power;

    const color = isDelete
        ? 'danger'
        : isActivate
            ? 'success'
            : 'warning';

    useEffect(() => {
        setConfirmation('');
        setError(null);
    }, [visible, type, action, entity?.id, entity?.name]);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) {
            return;
        }

        if (!visible) {
            if (dialog.open) {
                dialog.close();
            }

            return;
        }

        const previousFocus = document.activeElement;

        if (!dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog.open) {
                dialog.close();
            }

            if (
                previousFocus instanceof HTMLElement &&
                previousFocus.isConnected
            ) {
                previousFocus.focus();
            }
        };
    }, [visible]);

    function handleClose() {
        if (!busy && !submittingRef.current) {
            onClose?.();
        }
    }

    async function handleConfirm(event) {
        event.preventDefault();

        if (
            !visible ||
            !canManage ||
            !confirmationValid ||
            busy ||
            submittingRef.current ||
            !onConfirm
        ) {
            return;
        }

        submittingRef.current = true;
        setSubmitting(true);
        setError(null);

        try {
            const result = await onConfirm(
                action,
                entity
            );

            if (result?.success === true) {
                onClose?.();
                return;
            }

            setError(
                result?.message ||
                'Impossible de réaliser cette opération.'
            );
        } catch (error) {
            setError(
                error?.userMessage ||
                'Une erreur est survenue.'
            );
        } finally {
            submittingRef.current = false;
            setSubmitting(false);
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="catalog-modal catalog-confirm-modal"
            aria-labelledby="catalog-confirm-title"
            onCancel={event => {
                event.preventDefault();
                handleClose();
            }}
        >
            <form
                className="catalog-modal-form"
                onSubmit={handleConfirm}
                noValidate
            >
                <div className="catalog-modal-header">
                    <div className="catalog-modal-heading">
                        <div
                            className={`catalog-modal-icon catalog-modal-icon-${color}`}
                        >
                            <Icon size={24} />
                        </div>

                        <div>
                            <h2 id="catalog-confirm-title">
                                {title}
                            </h2>

                            <p>Confirmation de l’opération</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="catalog-modal-close"
                        aria-label="Fermer"
                        disabled={busy}
                        onClick={handleClose}
                    >
                        <X size={22} />
                    </button>
                </div>

                <div className="catalog-modal-body">
                    {error && (
                        <div
                            className="catalog-form-alert"
                            role="alert"
                        >
                            <AlertCircle size={19} />
                            <span>{error}</span>
                        </div>
                    )}

                    <p className="catalog-confirm-message">
                        Voulez-vous vraiment
                        {' '}
                        {actionLabel.toLowerCase()}
                        {' '}
                        {entityLabel}
                        {' '}
                        <strong>{entity?.name}</strong>
                        {' '}?
                    </p>

                    {isActivate && (
                        <div className="catalog-confirm-info">
                            Cette {label} sera de nouveau
                            disponible dans les listes actives.
                        </div>
                    )}

                    {isDeactivate && (
                        <div className="catalog-confirm-warning">
                            <AlertTriangle size={21} />

                            <span>
                                Cette {label} ne sera plus
                                disponible pour les nouvelles
                                sélections. Les données existantes
                                seront conservées.
                            </span>
                        </div>
                    )}

                    {isDelete && (
                        <>
                            <div className="catalog-confirm-danger">
                                <AlertTriangle size={21} />

                                <span>
                                    Cette {label} sera retirée
                                    des listes courantes.
                                    Cette action ne pourra pas
                                    être annulée depuis cette
                                    interface.
                                </span>
                            </div>

                            <div className="catalog-form-field">
                                <label htmlFor="catalog-confirm-name">
                                    Saisissez exactement le nom
                                    pour confirmer :
                                </label>

                                <strong className="catalog-confirm-target">
                                    {entity?.name}
                                </strong>

                                <input
                                    id="catalog-confirm-name"
                                    type="text"
                                    value={confirmation}
                                    placeholder={`Nom de la ${label}`}
                                    autoComplete="off"
                                    autoFocus
                                    disabled={busy}
                                    onChange={event => {
                                        setConfirmation(
                                            event.target.value
                                        );

                                        setError(null);
                                    }}
                                />
                            </div>
                        </>
                    )}
                </div>

                <div className="catalog-modal-footer">
                    <button
                        type="button"
                        className="catalog-secondary-button"
                        disabled={busy}
                        onClick={handleClose}
                    >
                        Annuler
                    </button>

                    <button
                        type="submit"
                        className={`catalog-confirm-button catalog-confirm-${color}-button`}
                        disabled={
                            busy ||
                            !canManage ||
                            !confirmationValid ||
                            !onConfirm
                        }
                    >
                        {busy ? (
                            <LoaderCircle
                                size={18}
                                className="catalog-spin"
                            />
                        ) : (
                            <Icon size={18} />
                        )}

                        {busy
                            ? 'Traitement...'
                            : actionLabel}
                    </button>
                </div>
            </form>
        </dialog>
    );
}
