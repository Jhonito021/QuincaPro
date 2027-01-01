
import {
    useState,
    useCallback
} from 'react';

import {
    Users,
    UserPlus,
    ShieldAlert,
    CheckCircle2,
    AlertCircle,
    X,
    LoaderCircle
} from 'lucide-react';

import useAuth from '../../hooks/useAuth.js';
import usePermissions from '../../hooks/usePermissions.js';

import useUsers from './hooks/useUsers.js';

import UserStats from './components/UserStats.jsx';
import UserFilters from './components/UserFilters.jsx';
import UserTable from './components/UserTable.jsx';
import UserPagination from './components/UserPagination.jsx';
import UserFormModal from './components/UserFormModal.jsx';
import UserDetailsModal from './components/UserDetailsModal.jsx';
import ResetPasswordModal from './components/ResetPasswordModal.jsx';

import UserConfirmModal, {
    USER_ACTIONS
} from './components/UserConfirmModal.jsx';

import './UsersPage.css';

const INITIAL_MODAL = Object.freeze({
    type: null,
    user: null,
    action: null
});

function UsersPageContent() {
    const {
        user: currentUser,
        refreshUser
    } = useAuth();

    const {
        canCreateUsers,
        canUpdateUsers,
        canChangeUserStatus,
        canResetUserPassword,
        canRevokeUserSessions,
        canDeleteUsers
    } = usePermissions();

    const {
        users,
        stats,
        filters,
        pagination,
        limit,

        loading,
        statsLoading,
        saving,

        error,
        statsError,
        actionError,
        success,

        loadUsers,
        loadStats,
        refresh,

        updateFilters,
        resetFilters,
        changePage,
        changeLimit,

        createUser,
        updateUser,
        changeStatus,
        resetPassword,
        revokeSessions,
        deleteUser,

        clearMessages
    } = useUsers();

    const [modal, setModal] = useState(
        INITIAL_MODAL
    );

    /**
     * Fermer la fenêtre active.
     */
    const closeModal = useCallback(() => {
        setModal(INITIAL_MODAL);
    }, []);

    /**
     * Ouvrir une fenêtre modale.
     */
    const openModal = useCallback((
        type,
        user = null,
        action = null
    ) => {
        if (saving) {
            return;
        }

        clearMessages();

        setModal({
            type,
            user,
            action
        });

    }, [saving, clearMessages]);

    /**
     * Création d'un utilisateur.
     */
    function handleCreate() {
        if (!canCreateUsers) {
            return;
        }

        openModal('create');
    }

    /**
     * Afficher les détails.
     */
    function handleView(user) {
        openModal('details', user);
    }

    /**
     * Modifier un utilisateur.
     */
    function handleEdit(user) {
        if (!canUpdateUsers) {
            return;
        }

        openModal('edit', user);
    }

    /**
     * Activer ou désactiver un compte.
     */
    function handleChangeStatus(user, isActive) {
        if (
            !canChangeUserStatus ||
            user.id === currentUser?.id
        ) {
            return;
        }

        openModal(
            'confirm',
            user,
            isActive
                ? USER_ACTIONS.ACTIVATE
                : USER_ACTIONS.DEACTIVATE
        );
    }

    /**
     * Réinitialiser un mot de passe.
     */
    function handleResetPassword(user) {
        if (!canResetUserPassword) {
            return;
        }

        openModal('password', user);
    }

    /**
     * Révoquer les sessions.
     */
    function handleRevokeSessions(user) {
        if (
            !canRevokeUserSessions ||
            user.id === currentUser?.id
        ) {
            return;
        }

        openModal(
            'confirm',
            user,
            USER_ACTIONS.REVOKE
        );
    }

    /**
     * Supprimer un utilisateur.
     */
    function handleDelete(user) {
        if (
            !canDeleteUsers ||
            user.id === currentUser?.id
        ) {
            return;
        }

        openModal(
            'confirm',
            user,
            USER_ACTIONS.DELETE
        );
    }

    /**
     * Enregistrer le formulaire utilisateur.
     */
    async function handleFormSubmit(data) {
        if (modal.type === 'create') {
            if (!canCreateUsers) {
                return {
                    success: false,
                    message: 'Permission insuffisante.'
                };
            }

            return createUser(data);
        }

        if (
            modal.type === 'edit' &&
            modal.user?.id
        ) {
            if (!canUpdateUsers) {
                return {
                    success: false,
                    message: 'Permission insuffisante.'
                };
            }

            const result = await updateUser(
                modal.user.id,
                data
            );

            // Actualiser le profil connecté
            // si son propre compte a été modifié.
            if (
                result.success &&
                modal.user.id === currentUser?.id
            ) {
                try {
                    await refreshUser();
                } catch {
                    // La modification est déjà enregistrée.
                    // AuthContext gère les sessions invalides.
                }
            }

            return result;
        }

        return {
            success: false,
            message: 'Opération invalide.'
        };
    }

    /**
     * Enregistrer le nouveau mot de passe.
     */
    async function handlePasswordSubmit(
        id,
        password,
        confirmation
    ) {
        if (
            !canResetUserPassword ||
            modal.type !== 'password' ||
            modal.user?.id !== id
        ) {
            return {
                success: false,
                message: 'Opération non autorisée.'
            };
        }

        return resetPassword(
            id,
            password,
            confirmation
        );
    }

    /**
     * Exécuter une action confirmée.
     */
    async function handleConfirm(action, user) {
        if (
            !user?.id ||
            user.id === currentUser?.id ||
            modal.type !== 'confirm' ||
            modal.user?.id !== user.id ||
            modal.action !== action
        ) {
            return {
                success: false,
                message: 'Opération non autorisée.'
            };
        }

        switch (action) {
            case USER_ACTIONS.ACTIVATE:
                if (canChangeUserStatus) {
                    return changeStatus(user.id, true);
                }
                break;

            case USER_ACTIONS.DEACTIVATE:
                if (canChangeUserStatus) {
                    return changeStatus(user.id, false);
                }
                break;

            case USER_ACTIONS.REVOKE:
                if (canRevokeUserSessions) {
                    return revokeSessions(user.id);
                }
                break;

            case USER_ACTIONS.DELETE:
                if (canDeleteUsers) {
                    return deleteUser(user.id);
                }
                break;

            default:
                break;
        }

        return {
            success: false,
            message: 'Action invalide ou permission insuffisante.'
        };
    }

    const isFormOpen =
        modal.type === 'create' ||
        modal.type === 'edit';

    return (
        <div className="users-page">

            {/* En-tête de la page */}

            <header className="users-page-header">
                <div className="users-page-heading">
                    <div className="users-page-icon">
                        <Users
                            size={27}
                            strokeWidth={1.9}
                            aria-hidden="true"
                        />
                    </div>

                    <div>
                        <h1>Utilisateurs</h1>

                        <p>
                            Gérez les comptes, les rôles
                            et les accès à QuincaPro.
                        </p>
                    </div>
                </div>

                {canCreateUsers && (
                    <button
                        type="button"
                        className="users-create-button"
                        onClick={handleCreate}
                        disabled={saving}
                    >
                        <UserPlus
                            size={19}
                            aria-hidden="true"
                        />

                        Nouvel utilisateur
                    </button>
                )}
            </header>

            {/* Notification de succès */}

            {success && (
                <div
                    className="users-notification success"
                    role="status"
                >
                    <CheckCircle2
                        size={20}
                        aria-hidden="true"
                    />

                    <span>{success}</span>

                    <button
                        type="button"
                        aria-label="Fermer la notification"
                        onClick={clearMessages}
                    >
                        <X size={17} />
                    </button>
                </div>
            )}

            {/* Notification d'erreur */}

            {actionError && !modal.type && (
                <div
                    className="users-notification error"
                    role="alert"
                >
                    <AlertCircle
                        size={20}
                        aria-hidden="true"
                    />

                    <span>{actionError}</span>

                    <button
                        type="button"
                        aria-label="Fermer la notification"
                        onClick={clearMessages}
                    >
                        <X size={17} />
                    </button>
                </div>
            )}

            {/* Statistiques */}

            <UserStats
                stats={stats}
                loading={statsLoading}
                error={statsError}
                onRetry={loadStats}
            />

            {/* Recherche et filtres */}

            <UserFilters
                filters={filters}
                onChange={updateFilters}
                onReset={resetFilters}
                onRefresh={refresh}
                loading={loading || statsLoading}
                disabled={saving}
                total={pagination.total}
                limit={limit}
                onLimitChange={changeLimit}
            />

            {/* Tableau des utilisateurs */}

            <UserTable
                users={users}
                loading={loading}
                saving={saving}
                error={error}
                onView={handleView}
                onEdit={handleEdit}
                onChangeStatus={handleChangeStatus}
                onResetPassword={handleResetPassword}
                onRevokeSessions={handleRevokeSessions}
                onDelete={handleDelete}
                onRetry={loadUsers}
            />

            {/* Pagination */}

            {!error && (
                <UserPagination
                    pagination={pagination}
                    onPageChange={changePage}
                    loading={loading}
                    disabled={saving}
                />
            )}

            {/* Création et modification */}

            <UserFormModal
                open={isFormOpen}
                mode={
                    modal.type === 'edit'
                        ? 'edit'
                        : 'create'
                }
                user={modal.user}
                saving={saving}
                onClose={closeModal}
                onSubmit={handleFormSubmit}
            />

            {/* Détails */}

            <UserDetailsModal
                open={modal.type === 'details'}
                user={modal.user}
                onClose={closeModal}
            />

            {/* Réinitialisation du mot de passe */}

            <ResetPasswordModal
                open={modal.type === 'password'}
                user={modal.user}
                saving={saving}
                onClose={closeModal}
                onSubmit={handlePasswordSubmit}
            />

            {/* Confirmation des actions sensibles */}

            <UserConfirmModal
                open={modal.type === 'confirm'}
                action={modal.action}
                user={modal.user}
                saving={saving}
                onClose={closeModal}
                onConfirm={handleConfirm}
            />

        </div>
    );
}

export default function UsersPage() {
    const {
        user,
        loading,
        isAuthenticated,
        canViewUsers
    } = usePermissions();

    if (loading) {
        return (
            <div
                className="users-page-state"
                role="status"
            >
                <LoaderCircle
                    size={32}
                    className="user-table-spinner"
                />

                <p>Vérification des permissions...</p>
            </div>
        );
    }

    if (!isAuthenticated || !canViewUsers) {
        return (
            <div
                className="users-page-state users-page-denied"
                role="alert"
            >
                <ShieldAlert size={42} />

                <h2>Accès refusé</h2>

                <p>
                    Vous ne disposez pas des permissions
                    nécessaires pour gérer les utilisateurs.
                </p>
            </div>
        );
    }

    return (
        <UsersPageContent key={user.id} />
    );
}
