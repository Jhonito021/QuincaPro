
import {
    Users,
    UserRound,
    ShieldCheck,
    Pencil,
    KeyRound,
    Power,
    LogOut,
    Trash2,
    Eye,
    AlertCircle,
    RefreshCw,
    LoaderCircle,
    SearchX
} from 'lucide-react';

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

function formatDate(value) {
    if (!value) {
        return 'Jamais';
    }

    const normalized = typeof value === 'string'
        ? value.replace(
            /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/,
            '$1T$2Z'
        )
        : value;

    const date = new Date(normalized);

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    return dateFormatter.format(date);
}

function ActionButton({
    icon: Icon,
    label,
    onClick,
    disabled = false,
    variant = 'default'
}) {
    return (
        <button
            type="button"
            className={`user-action-btn user-action-${variant}`}
            title={label}
            aria-label={label}
            onClick={onClick}
            disabled={disabled}
        >
            <Icon
                size={17}
                strokeWidth={1.8}
                aria-hidden="true"
            />
        </button>
    );
}

export default function UserTable({
    users = [],
    loading = false,
    saving = false,
    error = null,

    onView,
    onEdit,
    onChangeStatus,
    onResetPassword,
    onRevokeSessions,
    onDelete,
    onRetry
}) {
    const {
        user: currentUser,

        canViewUsers,
        canUpdateUsers,
        canChangeUserStatus,
        canResetUserPassword,
        canRevokeUserSessions,
        canDeleteUsers
    } = usePermissions();

    if (!canViewUsers) {
        return null;
    }

    return (
        <section
            className="user-table-card"
            aria-label="Liste des utilisateurs"
            aria-busy={loading}
        >
            <div className="user-table-header">
                <Users size={20} aria-hidden="true" />

                <h3>Liste des utilisateurs</h3>
            </div>

            {loading ? (
                <div
                    className="user-table-state"
                    role="status"
                >
                    <LoaderCircle
                        size={30}
                        className="user-table-spinner"
                    />

                    <p>Chargement des utilisateurs...</p>
                </div>

            ) : error ? (
                <div
                    className="user-table-state user-table-error"
                    role="alert"
                >
                    <AlertCircle size={34} />

                    <h4>Impossible de charger les utilisateurs</h4>

                    <p>{error}</p>

                    {onRetry && (
                        <button
                            type="button"
                            className="user-filter-button"
                            onClick={onRetry}
                            disabled={saving}
                        >
                            <RefreshCw size={16} />
                            Réessayer
                        </button>
                    )}
                </div>

            ) : users.length === 0 ? (
                <div className="user-table-state">
                    <SearchX size={38} />

                    <h4>Aucun utilisateur trouvé</h4>

                    <p>
                        Essayez de modifier vos critères
                        de recherche.
                    </p>
                </div>

            ) : (
                <div className="user-table-scroll">
                    <table className="user-table">
                        <thead>
                            <tr>
                                <th scope="col">Utilisateur</th>
                                <th scope="col">Rôle</th>
                                <th scope="col">Statut</th>
                                <th scope="col">Dernière connexion</th>
                                <th scope="col">Créé le</th>
                                <th scope="col">Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {users.map(user => {
                                const isSelf =
                                    user.id === currentUser?.id;

                                const isAdmin =
                                    user.role === ROLES.ADMIN;

                                const isActive =
                                    user.is_active === true;

                                const AvatarIcon = isAdmin
                                    ? ShieldCheck
                                    : UserRound;

                                return (
                                    <tr key={user.id}>
                                        <td>
                                            <div className="user-table-profile">
                                                <div
                                                    className={
                                                        `user-table-avatar ${
                                                            isAdmin
                                                                ? 'admin'
                                                                : 'cashier'
                                                        }`
                                                    }
                                                >
                                                    <AvatarIcon
                                                        size={21}
                                                        aria-hidden="true"
                                                    />
                                                </div>

                                                <div className="user-table-identity">
                                                    <strong>
                                                        {user.name}

                                                        {isSelf && (
                                                            <span className="user-self-label">
                                                                Vous
                                                            </span>
                                                        )}
                                                    </strong>

                                                    <span>
                                                        @{user.username}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <span
                                                className={
                                                    `user-role-badge ${getRoleColor(user.role)}`
                                                }
                                            >
                                                {getRoleLabel(user.role)}
                                            </span>
                                        </td>

                                        <td>
                                            <span
                                                className={
                                                    `user-status-badge ${
                                                        isActive
                                                            ? 'active'
                                                            : 'inactive'
                                                    }`
                                                }
                                            >
                                                <span
                                                    className="user-status-dot"
                                                    aria-hidden="true"
                                                />

                                                {isActive
                                                    ? 'Actif'
                                                    : 'Inactif'}
                                            </span>
                                        </td>

                                        <td className="user-table-date">
                                            {formatDate(user.last_login_at)}
                                        </td>

                                        <td className="user-table-date">
                                            {formatDate(user.created_at)}
                                        </td>

                                        <td>
                                            <div className="user-table-actions">
                                                {onView && (
                                                    <ActionButton
                                                        icon={Eye}
                                                        label={`Voir ${user.name}`}
                                                        onClick={() => onView(user)}
                                                        disabled={saving}
                                                    />
                                                )}

                                                {canUpdateUsers && onEdit && (
                                                    <ActionButton
                                                        icon={Pencil}
                                                        label={`Modifier ${user.name}`}
                                                        onClick={() => onEdit(user)}
                                                        disabled={saving}
                                                    />
                                                )}

                                                {canResetUserPassword &&
                                                    onResetPassword && (
                                                        <ActionButton
                                                            icon={KeyRound}
                                                            label={`Réinitialiser le mot de passe de ${user.name}`}
                                                            onClick={() =>
                                                                onResetPassword(user)
                                                            }
                                                            disabled={saving}
                                                            variant="warning"
                                                        />
                                                    )}

                                                {!isSelf &&
                                                    canChangeUserStatus &&
                                                    onChangeStatus && (
                                                        <ActionButton
                                                            icon={Power}
                                                            label={
                                                                isActive
                                                                    ? `Désactiver ${user.name}`
                                                                    : `Activer ${user.name}`
                                                            }
                                                            onClick={() =>
                                                                onChangeStatus(
                                                                    user,
                                                                    !isActive
                                                                )
                                                            }
                                                            disabled={saving}
                                                            variant={
                                                                isActive
                                                                    ? 'warning'
                                                                    : 'success'
                                                            }
                                                        />
                                                    )}

                                                {!isSelf &&
                                                    canRevokeUserSessions &&
                                                    onRevokeSessions && (
                                                        <ActionButton
                                                            icon={LogOut}
                                                            label={`Révoquer les sessions de ${user.name}`}
                                                            onClick={() =>
                                                                onRevokeSessions(user)
                                                            }
                                                            disabled={saving}
                                                        />
                                                    )}

                                                {!isSelf &&
                                                    canDeleteUsers &&
                                                    onDelete && (
                                                        <ActionButton
                                                            icon={Trash2}
                                                            label={`Supprimer ${user.name}`}
                                                            onClick={() =>
                                                                onDelete(user)
                                                            }
                                                            disabled={saving}
                                                            variant="danger"
                                                        />
                                                    )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
