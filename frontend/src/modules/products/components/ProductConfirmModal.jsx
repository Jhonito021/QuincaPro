
import {
    useEffect,
    useRef,
    useState
} from 'react';

import {
    Power,
    Trash2,
    X,
    AlertTriangle,
    AlertCircle,
    LoaderCircle
} from 'lucide-react';

import usePermissions
    from '../../../hooks/usePermissions.js';

import {
    PERMISSIONS
} from '../../../constants/permissions.js';

export const PRODUCT_ACTIONS = Object.freeze({
    ACTIVATE: 'activate',
    DEACTIVATE: 'deactivate',
    DELETE: 'delete'
});

const ACTION_CONFIG = {
    activate: {
        title: 'Activer le produit',
        message: 'Ce produit sera de nouveau actif.',
        button: 'Activer',
        icon: Power,
        color: 'success'
    },
    deactivate: {
        title: 'Désactiver le produit',
        message: 'Ce produit ne sera plus disponible parmi les produits actifs.',
        button: 'Désactiver',
        icon: Power,
        color: 'warning'
    },
    delete: {
        title: 'Supprimer le produit',
        message: 'Le produit sera supprimé du catalogue. Cette action ne peut pas être annulée depuis cette interface.',
        button: 'Supprimer',
        icon: Trash2,
        color: 'danger'
    }
};

export default function ProductConfirmModal({
    open = false,
    product = null,
    action = null,
    saving = false,
    onClose,
    onConfirm
}) {
    const { can } = usePermissions();

    const dialogRef = useRef(null);
    const submittingRef = useRef(false);

    const [confirmation, setConfirmation] =
        useState('');

    const [message, setMessage] =
        useState(null);

    const [submitting, setSubmitting] =
        useState(false);

    const config = ACTION_CONFIG[action];

    const isDelete =
        action === PRODUCT_ACTIONS.DELETE;

    const allowed = can(
        isDelete
            ? PERMISSIONS.PRODUCTS_DELETE
            : PERMISSIONS.PRODUCTS_UPDATE
    );

    const compatible =
        Boolean(product?.id) &&
        (
            isDelete ||
            (
                action === PRODUCT_ACTIONS.ACTIVATE &&
                product.is_active === false
            ) ||
            (
                action === PRODUCT_ACTIONS.DEACTIVATE &&
                product.is_active === true
            )
        );

    const visible = Boolean(
        open &&
        config &&
        allowed &&
        compatible
    );

    const busy = saving || submitting;

    const hasStock =
        Number(product?.stock_quantity) !== 0;

    const canConfirm =
        !busy &&
        (
            !isDelete ||
            (
                !hasStock &&
                confirmation === product?.name
            )
        );

    useEffect(() => {
        if (visible) {
            setConfirmation('');
            setMessage(null);
        }
    }, [visible, product, action]);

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

    function closeModal() {
        if (!busy) {
            onClose?.();
        }
    }

    async function handleConfirm(event) {
        event.preventDefault();

        if (
            !allowed ||
            !compatible ||
            !canConfirm ||
            submittingRef.current ||
            !onConfirm
        ) {
            return;
        }

        submittingRef.current = true;

        setSubmitting(true);
        setMessage(null);

        try {
            const result = await onConfirm(
                action,
                product
            );

            if (result?.success) {
                onClose?.();
            } else {
                setMessage(
                    result?.message ||
                    'Impossible d’effectuer cette action.'
                );
            }
        } catch (error) {
            setMessage(
                error?.userMessage ||
                'Une erreur est survenue.'
            );
        } finally {
            submittingRef.current = false;
            setSubmitting(false);
        }
    }

    if (!visible) return null;

    const Icon = config.icon;

    return (
        <dialog
            ref={dialogRef}
            className="catalog-modal catalog-confirm-modal"
            aria-labelledby="product-confirm-title"
            onCancel={event => {
                event.preventDefault();
                closeModal();
            }}
        >
            <form
                className="catalog-modal-form"
                onSubmit={handleConfirm}
            >
                <header className="catalog-modal-header">
                    <div className="catalog-modal-heading">
                        <div
                            className={`
                                catalog-modal-icon
                                catalog-modal-icon-${config.color}
                            `}
                        >
                            <Icon size={24} />
                        </div>

                        <h2 id="product-confirm-title">
                            {config.title}
                        </h2>
                    </div>

                    <button
                        type="button"
                        className="catalog-modal-close"
                        aria-label="Fermer"
                        disabled={busy}
                        onClick={closeModal}
                    >
                        <X size={22} />
                    </button>
                </header>

                <div className="catalog-modal-body">
                    {message && (
                        <div
                            className="catalog-form-alert"
                            role="alert"
                        >
                            <AlertCircle size={20} />
                            <span>{message}</span>
                        </div>
                    )}

                    <p className="catalog-confirm-message">
                        {config.message}
                    </p>

                    <div className="catalog-confirm-target">
                        <strong>{product.name}</strong>

                        <span>{product.reference}</span>
                    </div>

                    {isDelete && hasStock && (
                        <div
                            className="catalog-confirm-danger"
                            role="alert"
                        >
                            <AlertTriangle size={20} />

                            <span>
                                Suppression impossible :
                                le stock doit être nul.
                            </span>
                        </div>
                    )}

                    {isDelete && !hasStock && (
                        <>
                            <div className="catalog-confirm-warning">
                                <AlertTriangle size={20} />

                                <span>
                                    Saisissez exactement la désignation
                                    du produit pour confirmer.
                                </span>
                            </div>

                            <label className="catalog-form-field">
                                <span>Désignation du produit</span>

                                <input
                                    type="text"
                                    value={confirmation}
                                    placeholder={product.name}
                                    maxLength={300}
                                    disabled={busy}
                                    autoComplete="off"
                                    onChange={event =>
                                        setConfirmation(
                                            event.target.value
                                        )
                                    }
                                />
                            </label>
                        </>
                    )}
                </div>

                <footer className="catalog-modal-footer">
                    <button
                        type="button"
                        className="catalog-secondary-button"
                        disabled={busy}
                        onClick={closeModal}
                    >
                        Annuler
                    </button>

                    <button
                        type="submit"
                        className={`
                            catalog-confirm-button
                            catalog-confirm-${config.color}-button
                        `}
                        disabled={!canConfirm}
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
                            : config.button}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}
