
import { randomUUID } from 'node:crypto';

import db from '../../config/sqlite.js';

import * as repository from './users.local.repository.js';

import {
    revokeUserSessions
} from '../auth/session.local.repository.js';

import {
    hashPassword
} from '../../utils/password.js';

import { ROLES } from '../../constants/roles.js';

import {
    validateCreateUser,
    validateUpdateUser,
    validateChangeStatus,
    validateResetPassword,
    validateUserId,
    validateUserFilters
} from './users.validator.js';

/**
 * Construire une erreur métier.
 */
function serviceError(
    message,
    statusCode = 400,
    errors = null
) {
    const error = new Error(message);

    error.statusCode = statusCode;

    if (errors) {
        error.errors = errors;
    }

    return error;
}

/**
 * Vérifier l'autorisation administrateur.
 */
function requireAdmin(actor) {
    if (!actor?.id) {
        throw serviceError(
            'Authentification requise.',
            401
        );
    }

    const currentActor =
        repository.findUserById(actor.id);

    if (
        !currentActor?.is_active ||
        currentActor.role !== ROLES.ADMIN
    ) {
        throw serviceError(
            'Accès réservé aux administrateurs.',
            403
        );
    }

    return currentActor;
}

/**
 * Valider les données.
 */
function validate(result) {
    if (!result.valid) {
        throw serviceError(
            result.message,
            422,
            result.errors
        );
    }

    return result.data;
}

/**
 * Valider un identifiant.
 */
function normalizeId(id) {
    const result = validateUserId(id);

    if (!result.valid) {
        throw serviceError(
            result.message,
            422
        );
    }

    return result.value;
}

/**
 * Récupérer un utilisateur existant.
 */
function requireUser(id) {
    const user = repository.findUserById(id);

    if (!user) {
        throw serviceError(
            'Utilisateur introuvable.',
            404
        );
    }

    return user;
}

/**
 * Protéger le dernier administrateur actif.
 */
function protectLastAdmin(user) {
    if (
        user.role === ROLES.ADMIN &&
        user.is_active &&
        repository.countActiveAdmins() <= 1
    ) {
        throw serviceError(
            'Le dernier administrateur actif doit être conservé.',
            409
        );
    }
}

/**
 * Empêcher une opération sur son propre compte.
 */
function preventSelfAction(actor, user) {
    if (actor.id === user.id) {
        throw serviceError(
            'Cette opération est interdite sur votre propre compte.',
            403
        );
    }
}

/**
 * Liste des utilisateurs.
 */
export function getUsers(actor, query = {}) {
    requireAdmin(actor);

    const filters = validate(
        validateUserFilters(query)
    );

    return repository.findAllUsers(filters);
}

/**
 * Détails d'un utilisateur.
 */
export function getUser(actor, id) {
    requireAdmin(actor);

    return requireUser(normalizeId(id));
}

/**
 * Statistiques utilisateurs.
 */
export function getStats(actor) {
    requireAdmin(actor);

    return repository.getUserStats();
}

/**
 * Créer un utilisateur.
 */
export async function createUser(actor, input) {
    requireAdmin(actor);

    const data = validate(
        validateCreateUser(input)
    );

    const passwordHash = await hashPassword(
        data.password
    );

    const transaction = db.transaction(() => {
        requireAdmin(actor);

        if (
            repository.usernameExists(data.username)
        ) {
            throw serviceError(
                'Cet identifiant est déjà utilisé.',
                409
            );
        }

        return repository.createUser({
            id: randomUUID(),
            name: data.name,
            username: data.username,
            password_hash: passwordHash,
            role: data.role,
            is_active: data.is_active
        });
    });

    return transaction.immediate();
}

/**
 * Modifier un utilisateur.
 */
export function updateUser(actor, id, input) {
    id = normalizeId(id);

    const data = validate(
        validateUpdateUser(input)
    );

    const transaction = db.transaction(() => {
        const admin = requireAdmin(actor);

        const user = requireUser(id);

        if (
            data.username &&
            repository.usernameExists(
                data.username,
                id
            )
        ) {
            throw serviceError(
                'Cet identifiant est déjà utilisé.',
                409
            );
        }

        const roleChanged =
            data.role !== undefined &&
            data.role !== user.role;

        const usernameChanged =
            data.username !== undefined &&
            data.username !== user.username;

        if (roleChanged) {
            preventSelfAction(admin, user);

            if (data.role !== ROLES.ADMIN) {
                protectLastAdmin(user);
            }
        }

        const updatedUser =
            repository.updateUser(id, data);

        if (roleChanged || usernameChanged) {
            revokeUserSessions(
                id,
                'account_updated'
            );
        }

        return updatedUser;
    });

    return transaction.immediate();
}

/**
 * Activer ou désactiver un utilisateur.
 */
export function changeStatus(actor, id, input) {
    id = normalizeId(id);

    const data = validate(
        validateChangeStatus(input)
    );

    const transaction = db.transaction(() => {
        const admin = requireAdmin(actor);

        const user = requireUser(id);

        if (user.is_active === data.is_active) {
            return user;
        }

        if (!data.is_active) {
            preventSelfAction(admin, user);

            protectLastAdmin(user);
        }

        const updatedUser =
            repository.updateUserStatus(
                id,
                data.is_active
            );

        if (!data.is_active) {
            revokeUserSessions(
                id,
                'account_disabled'
            );
        }

        return updatedUser;
    });

    return transaction.immediate();
}

/**
 * Réinitialiser un mot de passe.
 */
export async function resetPassword(
    actor,
    id,
    input
) {
    requireAdmin(actor);

    id = normalizeId(id);

    const data = validate(
        validateResetPassword(input)
    );

    const passwordHash = await hashPassword(
        data.password
    );

    const transaction = db.transaction(() => {
        requireAdmin(actor);

        requireUser(id);

        repository.updateUserPassword(
            id,
            passwordHash
        );

        const revokedSessions =
            revokeUserSessions(
                id,
                'password_reset'
            );

        return {
            success: true,
            message: 'Mot de passe réinitialisé.',
            revoked_sessions: revokedSessions
        };
    });

    return transaction.immediate();
}

/**
 * Révoquer les sessions d'un utilisateur.
 */
export function revokeSessions(actor, id) {
    id = normalizeId(id);

    const transaction = db.transaction(() => {
        requireAdmin(actor);

        requireUser(id);

        const revokedSessions =
            revokeUserSessions(
                id,
                'admin_revocation'
            );

        return {
            success: true,
            message: 'Sessions révoquées.',
            revoked_sessions: revokedSessions
        };
    });

    return transaction.immediate();
}

/**
 * Supprimer logiquement un utilisateur.
 */
export function deleteUser(actor, id) {
    id = normalizeId(id);

    const transaction = db.transaction(() => {
        const admin = requireAdmin(actor);

        const user = requireUser(id);

        preventSelfAction(admin, user);

        protectLastAdmin(user);

        repository.softDeleteUser(id);

        revokeUserSessions(
            id,
            'account_deleted'
        );

        return {
            success: true,
            message: 'Utilisateur supprimé.'
        };
    });

    return transaction.immediate();
}
