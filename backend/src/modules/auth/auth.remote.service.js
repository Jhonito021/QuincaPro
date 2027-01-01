
import { randomUUID } from 'node:crypto';

import pool from '../../config/mysql.js';

import {
    findUserByUsername,
    findUserById
} from './auth.remote.repository.js';

import {
    findSessionByTokenHash,
    updateLastActivity,
    revokeSession
} from './session.remote.repository.js';

import { validateLogin } from './auth.validator.js';

import {
    hashPassword,
    verifyPassword
} from '../../utils/password.js';

import {
    generateToken,
    hashToken,
    isValidToken,
    generateExpirationDate
} from '../../utils/token.js';

const dummyHash = await hashPassword(generateToken());

function authError(message, statusCode = 401) {
    const error = new Error(message);
    error.statusCode = statusCode;

    return error;
}

function sanitizeUser(user) {
    return {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
        is_active: Boolean(user.is_active),
        last_login_at: user.last_login_at
    };
}

/**
 * Connecter un utilisateur distant.
 */
export async function login(data) {
    const validation = validateLogin(data);

    if (!validation.valid) {
        throw authError(validation.message, 422);
    }

    const { username, password } = validation.data;

    const user = await findUserByUsername(username);

    const passwordValid = await verifyPassword(
        password,
        user?.password_hash ?? dummyHash
    );

    if (!user || !passwordValid || !user.is_active) {
        throw authError('Identifiants incorrects.');
    }

    const token = generateToken();
    const expiresAt = generateExpirationDate();

    const mysqlExpiration = expiresAt
        .slice(0, 19)
        .replace('T', ' ');

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [users] = await connection.execute(`
            SELECT *
            FROM users
            WHERE id = ?
              AND deleted_at IS NULL
            FOR UPDATE
        `, [user.id]);

        const currentUser = users[0];

        if (
            !currentUser ||
            !currentUser.is_active ||
            currentUser.password_hash !== user.password_hash
        ) {
            throw authError('Identifiants incorrects.');
        }

        await connection.execute(`
            INSERT INTO sessions (
                id,
                user_id,
                token_hash,
                created_at,
                expires_at,
                last_activity_at
            ) VALUES (
                ?, ?, ?,
                UTC_TIMESTAMP(),
                ?,
                UTC_TIMESTAMP()
            )
        `, [
            randomUUID(),
            currentUser.id,
            hashToken(token),
            mysqlExpiration
        ]);

        await connection.execute(`
            UPDATE users
            SET last_login_at = UTC_TIMESTAMP()
            WHERE id = ?
        `, [currentUser.id]);

        const [updatedUsers] = await connection.execute(`
            SELECT *
            FROM users
            WHERE id = ?
        `, [currentUser.id]);

        await connection.commit();

        return {
            token,
            token_type: 'Bearer',
            expires_at: new Date(
                mysqlExpiration.replace(' ', 'T') + 'Z'
            ).toISOString(),
            user: sanitizeUser(updatedUsers[0])
        };

    } catch (error) {
        await connection.rollback().catch(() => {});

        throw error;

    } finally {
        connection.release();
    }
}

/**
 * Vérifier une session distante.
 */
export async function authenticate(token) {
    if (!isValidToken(token)) {
        throw authError('Session invalide.');
    }

    const session = await findSessionByTokenHash(
        hashToken(token)
    );

    if (!session) {
        throw authError('Session invalide ou expirée.');
    }

    const user = await findUserById(session.user_id);

    if (!user || !user.is_active) {
        await revokeSession(
            session.id,
            'account_disabled'
        );

        throw authError('Compte indisponible.');
    }

    if (!await updateLastActivity(session.id)) {
        throw authError('Session invalide ou expirée.');
    }

    return {
        user: sanitizeUser(user),
        session: {
            id: session.id,
            expires_at: session.expires_at
        }
    };
}

/**
 * Récupérer l'utilisateur connecté.
 */
export async function me(token) {
    const authentication = await authenticate(token);

    return authentication.user;
}

/**
 * Déconnecter un utilisateur.
 */
export async function logout(token) {
    if (!isValidToken(token)) {
        throw authError('Session invalide.');
    }

    const session = await findSessionByTokenHash(
        hashToken(token)
    );

    if (session) {
        await revokeSession(session.id, 'logout');
    }

    return {
        success: true,
        message: 'Déconnexion réussie.'
    };
}
