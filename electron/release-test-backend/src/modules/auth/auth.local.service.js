
import { randomUUID } from 'node:crypto';

import db from '../../config/sqlite.js';

import {
    findUserByUsername,
    findUserById,
    updateLastLogin
} from './auth.local.repository.js';

import {
    createSession,
    findSessionByTokenHash,
    updateLastActivity,
    revokeSession
} from './session.local.repository.js';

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
 * Connecter un utilisateur local.
 */
export async function login(data) {
    const validation = validateLogin(data);

    if (!validation.valid) {
        throw authError(validation.message, 422);
    }

    const { username, password } = validation.data;

    const user = findUserByUsername(username);

    const passwordValid = await verifyPassword(
        password,
        user?.password_hash ?? dummyHash
    );

    if (!user || !passwordValid || !user.is_active) {
        throw authError('Identifiants incorrects.');
    }

    const token = generateToken();
    const expiresAt = generateExpirationDate();

    const initializeSession = db.transaction(() => {
        const currentUser = findUserById(user.id);

        if (
            !currentUser ||
            !currentUser.is_active ||
            currentUser.password_hash !== user.password_hash
        ) {
            throw authError('Identifiants incorrects.');
        }

        createSession({
            id: randomUUID(),
            user_id: currentUser.id,
            token_hash: hashToken(token),
            expires_at: expiresAt
        });

        updateLastLogin(currentUser.id);

        return findUserById(currentUser.id);
    });

    const authenticatedUser = initializeSession.immediate();

    return {
        token,
        token_type: 'Bearer',
        expires_at: expiresAt,
        user: sanitizeUser(authenticatedUser)
    };
}

/**
 * Vérifier une session locale.
 */
export function authenticate(token) {
    if (!isValidToken(token)) {
        throw authError('Session invalide.');
    }

    const session = findSessionByTokenHash(
        hashToken(token)
    );

    if (!session) {
        throw authError('Session invalide ou expirée.');
    }

    const user = findUserById(session.user_id);

    if (!user || !user.is_active) {
        revokeSession(session.id, 'account_disabled');

        throw authError('Compte indisponible.');
    }

    if (!updateLastActivity(session.id)) {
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
export function me(token) {
    return authenticate(token).user;
}

/**
 * Déconnecter un utilisateur.
 */
export function logout(token) {
    if (!isValidToken(token)) {
        throw authError('Session invalide.');
    }

    const session = findSessionByTokenHash(
        hashToken(token)
    );

    if (session) {
        revokeSession(session.id, 'logout');
    }

    return {
        success: true,
        message: 'Déconnexion réussie.'
    };
}
