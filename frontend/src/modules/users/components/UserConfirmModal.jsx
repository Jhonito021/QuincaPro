
import {
    useState,
    useEffect,
    useRef,
    useId
} from 'react';

import {
    UserCheck,
    Power,
    LogOut,
    Trash2,
    UserRound,
    AlertCircle,
    LoaderCircle,
    X
} from 'lucide-react';

import usePermissions from '../../../hooks/usePermissions.js';

import {
    PERMISSIONS
} from '../../../constants/permissions.js';

export const USER_ACTIONS = Object.freeze({
    ACTIVATE: 'activate',
    DEACTIVATE: 'deactivate',
    REVOKE: 'revoke',
    DELETE: 'delete'
});

const ACTION_CONFIG = Object.freeze({
    [USER_ACTIONS.ACTIVATE]: {
        title: "Activer l'utilisateur",
        description:
            'Cet utilisateur pourra de nouveau se connecter à QuincaPro.',
        buttonLabel: 'Activer',
        loadingLabel: 'Activation...',
        icon: UserCheck,
        variant: 'success',
        permission: PERMISSIONS.USERS_CHANGE_STATUS
    },

    [USER_ACTIONS.DEACTIVATE]: {
        title: "Désactiver l'utilisateur",
        description:
            'Cet utilisateur ne pourra plus se connecter. Toutes ses sessions existantes seront révoquées.',
        buttonLabel: 'Désactiver',
        loadingLabel: 'Désactivation...',
        icon: Power,
        variant: 'warning',
        permission: PERMISSIONS.USERS_CHANGE_STATUS
    },

    [USER_ACTIONS.REVOKE]: {
        title: 'Révoquer les sessions',
        description:
            "Toutes les sessions existantes seront révoquées. L'utilisateur pourra se reconnecter si son compte est actif.",
        buttonLabel: 'Révoquer',
        loadingLabel: 'Révocation...',
        icon: LogOut,
        variant: 'warning',
        permission: PERMISSIONS.USERS_REVOKE_SESSIONS
    },

    [USER_ACTIONS.DELETE]: {
        title: "Supprimer l'utilisateur",
        description:
            'Le compte sera supprimé logiquement. Cette opération ne pourra pas être annulée depuis cette interface.',
        buttonLabel: 'Supprimer',
        loadingLabel: 'Suppression...',
        icon: Trash2,
        variant: 'danger',
        permission: PERMISSIONS.USERS_DELETE
    }
});

function UserConfirmContent({
    action,
    config,
    user,
    saving,
    onClose,
    onConfirm
}) {
    const dialogRef = useRef(null);
    const cancelRef = useRef(null);
    const submittingRef = useRef(false);
    const mountedRef = useRef(false);

    const formId = useId();

    const [confirmation, setConfirmation] =
        useState('');

    const [submitting, setSubmitting] =
        useState(false);

    const [error, setError] = useState(null);

    const busy = saving || submitting;

    const requiresConfirmation =
        action === USER_ACTIONS.DELETE;

    const isConfirmed =
        !requiresConfirmation ||
        confirmation === user.username;

    const ActionIcon = config.icon;

    useEffect(() => {
        mountedRef.current = true;

        const dialog = dialogRef.current;
        const previousFocus = document.activeElement;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        // Donner le focus à Annuler par sécurité.
        cancelRef.current?.focus();

        return () => {
            mountedRef.current = false;

            if (dialog?.open) {
                dialog.close();
            }

            if (previousFocus instanceof HTMLElement) {
                previousFocus.focus();
            }
        };
    }, []);

    function requestClose() {
        if (!busy && !submittingRef.current) {
            onClose?.();
        }
    }

    async function handleConfirm(event) {
        event.preventDefault();

        if (
            busy ||
            submittingRef.current ||
            !isConfirmed ||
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
                user
            );

            if (!mountedRef.current) {
                return;
            }

            if (result?.success === true) {
                onClose?.();
                return;
            }

            setError(
                result?.message ||
                "Impossible d'effectuer cette opération."
            );

        } catch (error) {
            if (mountedRef.current) {
                setError(
                    error?.userMessage ||
                    error?.response?.data?.message ||
                    'Une erreur est survenue.'
                );
            }

        } finally {
            submittingRef.current = false;

            if (mountedRef.current) {
                setSubmitting(false);
            }
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="user-form-dialog user-confirm-dialog"
            aria-labelledby={`${formId}-title`}
            aria-describedby={`${formId}-description`}
            onCancel={event => {
                event.preventDefault();
                requestClose();
            }}
        >
            <div className="user-form-modal">
                <form
                    onSubmit={handleConfirm}
                    aria-busy={busy}
                    noValidate
                >
                    <div className="user-modal-body">
                        <div className="user-confirm-top">
                            <button
                                type="button"
                                className="user-modal-close"
                                aria-label="Fermer"
                                disabled={busy}
                                onClick={requestClose}
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <div className="user-confirm-heading">
                            <div
                                className={
                                    `user-confirm-icon ${config.variant}`
                                }
                            >
                                <ActionIcon size={32} />
                            </div>

                            <h2 id={`${formId}-title`}>
                                {config.title}
                            </h2>

                            <p id={`${formId}-description`}>
                                {config.description}
                            </p>
                        </div>

                        <div className="user-modal-target">
                            <div className="user-modal-target-icon">
                                <UserRound size={23} />
                            </div>

                            <div className="user-modal-target-info">
                                <strong>{user.name}</strong>

                                <span>@{user.username}</span>
                            </div>
                        </div>

                        {error && (
                            <div
                                className="user-form-alert"
                                role="alert"
                            >
                                <AlertCircle size={18} />

                                <span>{error}</span>
                            </div>
                        )}

                        {requiresConfirmation && (
                            <div className="user-form-field">
                                <label
                                    htmlFor={`${formId}-confirmation`}
                                >
                                    Saisissez{' '}

                                    <strong className="user-confirm-username">
                                        {user.username}
                                    </strong>

                                    {' '}pour confirmer.
                                </label>

                                <div className="user-form-input">
                                    <input
                                        id={`${formId}-confirmation`}
                                        type="text"
                                        value={confirmation}
                                        placeholder="Identifiant de l'utilisateur"
                                        autoComplete="off"
                                        autoCapitalize="none"
                                        spellCheck={false}
                                        maxLength={50}
                                        disabled={busy}
                                        onChange={event =>
                                            setConfirmation(
                                                event.target.value
                                            )
                                        }
                                    />
                                </div>

                                <small>
                                    La confirmation doit correspondre
                                    exactement à l'identifiant.
                                </small>
                            </div>
                        )}
                    </div>

                    <footer className="user-modal-footer">
                        <button
                            ref={cancelRef}
                            type="button"
                            className="user-modal-btn secondary"
                            disabled={busy}
                            onClick={requestClose}
                        >
                            Annuler
                        </button>

                        <button
                            type="submit"
                            className={
                                `user-modal-btn ${config.variant}`
                            }
                            disabled={
                                busy ||
                                !isConfirmed ||
                                !onConfirm
                            }
                        >
                            {busy ? (
                                <LoaderCircle
                                    size={17}
                                    className="user-table-spinner"
                                />
                            ) : (
                                <ActionIcon size={17} />
                            )}

                            {busy
                                ? config.loadingLabel
                                : config.buttonLabel}
                        </button>
                    </footer>
                </form>
            </div>
        </dialog>
    );
}

export default function UserConfirmModal({
    open = false,
    action = null,
    user = null,
    saving = false,
    onClose,
    onConfirm
}) {
    const {
        user: currentUser,
        can
    } = usePermissions();

    if (
        !open ||
        !user?.id ||
        !Object.hasOwn(ACTION_CONFIG, action)
    ) {
        return null;
    }

    const config = ACTION_CONFIG[action];

    if (!can(config.permission)) {
        return null;
    }

    // Empêcher les actions sensibles
    // sur son propre compte.
    if (user.id === currentUser?.id) {
        return null;
    }

    return (
        <UserConfirmContent
            key={`${action}-${user.id}`}
            action={action}
            config={config}
            user={user}
            saving={saving}
            onClose={onClose}
            onConfirm={onConfirm}
        />
    );
}
