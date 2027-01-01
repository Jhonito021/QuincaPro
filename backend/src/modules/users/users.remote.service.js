
import { randomUUID } from 'node:crypto';

import pool from '../../config/mysql.js';

import * as repository from './users.remote.repository.js';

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
 * Exécuter une transaction MySQL.
 *
 * Les écritures utilisateurs sont sérialisées
 * pour protéger les règles administratives.
 */
async function withTransaction(callback) {
    const connection = await pool.getConnection();

    let lockAcquired = false;
    let transactionStarted = false;

    try {
        const [rows] = await connection.query(`
            SELECT GET_LOCK(
                'quincapro_users_write',
                10
            ) AS acquired
        `);

        lockAcquired =
            Number(rows[0].acquired) === 1;

        if (!lockAcquired) {
            throw serviceError(
                'Gestion des utilisateurs temporairement occupée.',
                503
            );
        }

        await connection.beginTransaction();

        transactionStarted = true;

        const result = await callback(connection);

        await connection.commit();

        transactionStarted = false;

        return result;

    } catch (error) {
        if (transactionStarted) {
            try {
                await connection.rollback();
            } catch {
                connection.destroy();
                throw error;
            }
        }

        if (error.code === 'ER_DUP_ENTRY') {
            throw serviceError(
                'Cet identifiant est déjà utilisé.',
                409
            );
        }

        throw error;

    } finally {
        let reusable = true;

        if (lockAcquired) {
            try {
                const [rows] =
                    await connection.query(`
                        SELECT RELEASE_LOCK(
                            'quincapro_users_write'
                        ) AS released
                    `);

                reusable =
                    Number(rows[0].released) === 1;

            } catch {
                reusable = false;
            }
        }

        if (reusable) {
            connection.release();
        } else {
            connection.destroy();
        }
    }
}

/**
 * Vérifier l'autorisation administrateur.
 */
async function requireAdmin(
    actor,
    connection = pool
) {
    if (!actor?.id) {
        throw serviceError(
            'Authentification requise.',
            401
        );
    }

    const currentActor =
        await repository.findUserById(
            actor.id,
            connection
        );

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
async function requireUser(
    id,
    connection = pool
) {
    const user = await repository.findUserById(
        id,
        connection
    );

    if (!user) {
        throw serviceError(
            'Utilisateur introuvable.',
            404
        );
    }

    return user;
}

/**
 * Verrouiller un compte pendant sa modification.
 */
async function lockUser(id, connection) {
    const [rows] = await connection.execute(`
        SELECT id
        FROM users
        WHERE id = ?
          AND deleted_at IS NULL
        FOR UPDATE
    `, [id]);

    if (rows.length === 0) {
        throw serviceError(
            'Utilisateur introuvable.',
            404
        );
    }
}

/**
 * Protéger le dernier administrateur actif.
 */
async function protectLastAdmin(
    user,
    connection
) {
    if (
        user.role === ROLES.ADMIN &&
        user.is_active
    ) {
        const count =
            await repository.countActiveAdmins(
                connection
            );

        if (count <= 1) {
            throw serviceError(
                'Le dernier administrateur actif doit être conservé.',
                409
            );
        }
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
 * Révoquer les sessions dans la même transaction.
 */
async function revokeUserSessions(
    id,
    reason,
    connection
) {
    const [result] = await connection.execute(`
        UPDATE sessions
        SET
            revoked_at = UTC_TIMESTAMP(),
            revoke_reason = ?
        WHERE user_id = ?
          AND revoked_at IS NULL
    `, [
        reason,
        id
    ]);

    return result.affectedRows;
}

/**
 * Liste des utilisateurs.
 */
export async function getUsers(
    actor,
    query = {}
) {
    await requireAdmin(actor);

    const filters = validate(
        validateUserFilters(query)
    );

    return repository.findAllUsers(filters);
}

/**
 * Détails d'un utilisateur.
 */
export async function getUser(actor, id) {
    await requireAdmin(actor);

    return requireUser(normalizeId(id));
}

/**
 * Statistiques utilisateurs.
 */
export async function getStats(actor) {
    await requireAdmin(actor);

    return repository.getUserStats();
}

/**
 * Créer un utilisateur.
 */
export async function createUser(actor, input) {
    await requireAdmin(actor);

    const data = validate(
        validateCreateUser(input)
    );

    const passwordHash = await hashPassword(
        data.password
    );

    return withTransaction(async connection => {
        await requireAdmin(actor, connection);

        const exists =
            await repository.usernameExists(
                data.username,
                null,
                connection
            );

        if (exists) {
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
        }, connection);
    });
}

/**
 * Modifier un utilisateur.
 */
export async function updateUser(
    actor,
    id,
    input
) {
    id = normalizeId(id);

    const data = validate(
        validateUpdateUser(input)
    );

    return withTransaction(async connection => {
        const admin = await requireAdmin(
            actor,
            connection
        );

        await lockUser(id, connection);

        const user = await requireUser(
            id,
            connection
        );

        if (data.username) {
            const exists =
                await repository.usernameExists(
                    data.username,
                    id,
                    connection
                );

            if (exists) {
                throw serviceError(
                    'Cet identifiant est déjà utilisé.',
                    409
                );
            }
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
                await protectLastAdmin(
                    user,
                    connection
                );
            }
        }

        const updatedUser =
            await repository.updateUser(
                id,
                data,
                connection
            );

        if (roleChanged || usernameChanged) {
            await revokeUserSessions(
                id,
                'account_updated',
                connection
            );
        }

        return updatedUser;
    });
}

/**
 * Activer ou désactiver un compte.
 */
export async function changeStatus(
    actor,
    id,
    input
) {
    id = normalizeId(id);

    const data = validate(
        validateChangeStatus(input)
    );

    return withTransaction(async connection => {
        const admin = await requireAdmin(
            actor,
            connection
        );

        await lockUser(id, connection);

        const user = await requireUser(
            id,
            connection
        );

        if (user.is_active === data.is_active) {
            return user;
        }

        if (!data.is_active) {
            preventSelfAction(admin, user);

            await protectLastAdmin(
                user,
                connection
            );
        }

        const updatedUser =
            await repository.updateUserStatus(
                id,
                data.is_active,
                connection
            );

        if (!data.is_active) {
            await revokeUserSessions(
                id,
                'account_disabled',
                connection
            );
        }

        return updatedUser;
    });
}

/**
 * Réinitialiser un mot de passe.
 */
export async function resetPassword(
    actor,
    id,
    input
) {
    await requireAdmin(actor);

    id = normalizeId(id);

    const data = validate(
        validateResetPassword(input)
    );

    const passwordHash = await hashPassword(
        data.password
    );

    return withTransaction(async connection => {
        await requireAdmin(actor, connection);

        await lockUser(id, connection);

        await requireUser(id, connection);

        await repository.updateUserPassword(
            id,
            passwordHash,
            connection
        );

        const revokedSessions =
            await revokeUserSessions(
                id,
                'password_reset',
                connection
            );

        return {
            success: true,
            message: 'Mot de passe réinitialisé.',
            revoked_sessions: revokedSessions
        };
    });
}

/**
 * Révoquer les sessions.
 */
export async function revokeSessions(
    actor,
    id
) {
    id = normalizeId(id);

    return withTransaction(async connection => {
        await requireAdmin(actor, connection);

        await lockUser(id, connection);

        await requireUser(id, connection);

        const revokedSessions =
            await revokeUserSessions(
                id,
                'admin_revocation',
                connection
            );

        return {
            success: true,
            message: 'Sessions révoquées.',
            revoked_sessions: revokedSessions
        };
    });
}

/**
 * Supprimer logiquement un utilisateur.
 */
export async function deleteUser(actor, id) {
    id = normalizeId(id);

    return withTransaction(async connection => {
        const admin = await requireAdmin(
            actor,
            connection
        );

        await lockUser(id, connection);

        const user = await requireUser(
            id,
            connection
        );

        preventSelfAction(admin, user);

        await protectLastAdmin(
            user,
            connection
        );

        await repository.softDeleteUser(
            id,
            connection
        );

        await revokeUserSessions(
            id,
            'account_deleted',
            connection
        );

        return {
            success: true,
            message: 'Utilisateur supprimé.'
        };
    });
}
