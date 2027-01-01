
import {
    useEffect,
    useRef,
    useState,
    useId
} from 'react';

import {
    UserRound,
    ShieldCheck,
    ContactRound,
    X,
    Clock,
    CalendarDays,
    RefreshCw,
    LoaderCircle,
    AlertCircle,
    Cloud,
    Fingerprint
} from 'lucide-react';

import usersService from '../users.service.js';

import usePermissions from '../../../hooks/usePermissions.js';

import {
    ROLES,
    getRoleLabel,
    getRoleColor
} from '../../../constants/roles.js';

const dateFormatter = new Intl.DateTimeFormat(
    'fr-FR',
    {
        dateStyle: 'short',
        timeStyle: 'short',
        timeZone: 'Indian/Antananarivo'
    }
);

const SYNC_LABELS = Object.freeze({
    pending: 'En attente',
    synced: 'Synchronisé',
    conflict: 'Conflit'
});

function formatDate(value, fallback = '—') {
    if (!value) {
        return fallback;
    }

    const normalized = typeof value === 'string'
        ? value.replace(
            /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})(\.\d+)?$/,
            '$1T$2$3Z'
        )
        : value;

    const date = new Date(normalized);

    return Number.isNaN(date.getTime())
        ? fallback
        : dateFormatter.format(date);
}

function DetailRow({
    icon: Icon,
    label,
    value
}) {
    return (
        <div className="user-detail-row">
            <div className="user-detail-label">
                <Icon
                    size={17}
                    aria-hidden="true"
                />

                <span>{label}</span>
            </div>

            <strong>{value ?? '—'}</strong>
        </div>
    );
}

function UserDetailsContent({
    user,
    currentUser,
    onClose
}) {
    const dialogRef = useRef(null);

    const titleId = useId();

    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reload, setReload] = useState(0);

    useEffect(() => {
        const dialog = dialogRef.current;
        const previousFocus = document.activeElement;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog?.open) {
                dialog.close();
            }

            if (previousFocus instanceof HTMLElement) {
                previousFocus.focus();
            }
        };
    }, []);

    useEffect(() => {
        let cancelled = false;

        async function loadDetails() {
            setLoading(true);
            setError(null);
            setDetails(null);

            try {
                const result = await usersService.getUser(
                    user.id
                );

                if (!cancelled) {
                    setDetails(result);
                }

            } catch (error) {
                if (!cancelled) {
                    setError(
                        error?.userMessage ||
                        error?.response?.data?.message ||
                        'Impossible de charger les informations.'
                    );
                }

            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void loadDetails();

        return () => {
            cancelled = true;
        };

    }, [user.id, reload]);

    const isAdmin =
        details?.role === ROLES.ADMIN;

    const isSelf =
        details?.id === currentUser?.id;

    const isActive =
        details?.is_active === true;

    const AvatarIcon = isAdmin
        ? ShieldCheck
        : UserRound;

    const syncStatus =
        details?.sync_status;

    const syncLabel =
        Object.hasOwn(SYNC_LABELS, syncStatus)
            ? SYNC_LABELS[syncStatus]
            : 'Non disponible';

    return (
        <dialog
            ref={dialogRef}
            className="user-form-dialog"
            aria-labelledby={titleId}
            onCancel={event => {
                event.preventDefault();
                onClose?.();
            }}
        >
            <div className="user-form-modal">
                <header className="user-modal-header">
                    <div className="user-modal-icon">
                        <ContactRound size={25} />
                    </div>

                    <div className="user-modal-heading">
                        <h2 id={titleId}>
                            Détails de l'utilisateur
                        </h2>

                        <p>
                            Informations du compte QuincaPro.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="user-modal-close"
                        aria-label="Fermer"
                        onClick={onClose}
                    >
                        <X size={21} />
                    </button>
                </header>

                <div
                    className="user-modal-body"
                    aria-busy={loading}
                >
                    {loading ? (
                        <div
                            className="user-table-state"
                            role="status"
                        >
                            <LoaderCircle
                                size={30}
                                className="user-table-spinner"
                            />

                            <p>Chargement des informations...</p>
                        </div>

                    ) : error ? (
                        <div
                            className="user-table-state user-table-error"
                            role="alert"
                        >
                            <AlertCircle size={32} />

                            <p>{error}</p>

                            <button
                                type="button"
                                className="user-filter-button"
                                onClick={() =>
                                    setReload(value => value + 1)
                                }
                            >
                                <RefreshCw size={16} />

                                Réessayer
                            </button>
                        </div>

                    ) : details && (
                        <>
                            <div className="user-detail-profile">
                                <div
                                    className={
                                        `user-detail-avatar ${
                                            isAdmin
                                                ? 'admin'
                                                : 'cashier'
                                        }`
                                    }
                                >
                                    <AvatarIcon size={36} />
                                </div>

                                <h3>{details.name}</h3>

                                <span className="user-detail-username">
                                    @{details.username}
                                </span>

                                {isSelf && (
                                    <span className="user-self-label">
                                        Votre compte
                                    </span>
                                )}

                                <div className="user-detail-badges">
                                    <span
                                        className={
                                            `user-role-badge ${getRoleColor(details.role)}`
                                        }
                                    >
                                        {getRoleLabel(details.role)}
                                    </span>

                                    <span
                                        className={
                                            `user-status-badge ${
                                                isActive
                                                    ? 'active'
                                                    : 'inactive'
                                            }`
                                        }
                                    >
                                        <span className="user-status-dot" />

                                        {isActive
                                            ? 'Actif'
                                            : 'Inactif'}
                                    </span>
                                </div>
                            </div>

                            <div className="user-detail-list">
                                <DetailRow
                                    icon={UserRound}
                                    label="Nom complet"
                                    value={details.name}
                                />

                                <DetailRow
                                    icon={Fingerprint}
                                    label="Identifiant"
                                    value={details.username}
                                />

                                <DetailRow
                                    icon={ShieldCheck}
                                    label="Rôle"
                                    value={getRoleLabel(details.role)}
                                />

                                <DetailRow
                                    icon={CalendarDays}
                                    label="Date de création"
                                    value={formatDate(details.created_at)}
                                />

                                <DetailRow
                                    icon={Clock}
                                    label="Dernière connexion"
                                    value={formatDate(
                                        details.last_login_at,
                                        'Jamais'
                                    )}
                                />

                                <DetailRow
                                    icon={RefreshCw}
                                    label="Dernière modification"
                                    value={formatDate(details.updated_at)}
                                />

                                <DetailRow
                                    icon={Cloud}
                                    label="Synchronisation"
                                    value={syncLabel}
                                />

                                <DetailRow
                                    icon={Clock}
                                    label="Dernière synchronisation"
                                    value={formatDate(
                                        details.synced_at,
                                        'Jamais'
                                    )}
                                />
                            </div>

                            <div className="user-detail-reference">
                                <span>Identifiant technique</span>

                                <code>{details.id}</code>
                            </div>
                        </>
                    )}
                </div>

                <footer className="user-modal-footer">
                    <button
                        type="button"
                        className="user-modal-btn primary"
                        onClick={onClose}
                    >
                        Fermer
                    </button>
                </footer>
            </div>
        </dialog>
    );
}

export default function UserDetailsModal({
    open = false,
    user = null,
    onClose
}) {
    const {
        user: currentUser,
        canViewUsers
    } = usePermissions();

    if (
        !open ||
        !user?.id ||
        !canViewUsers
    ) {
        return null;
    }

    return (
        <UserDetailsContent
            key={user.id}
            user={user}
            currentUser={currentUser}
            onClose={onClose}
        />
    );
}
