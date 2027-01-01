
import {
    randomBytes,
    createHash
} from 'node:crypto';

const TOKEN_BYTES = 32;

const TOKEN_PATTERN = /^[a-f0-9]{64}$/;

const SESSION_DURATION_MS = 12 * 60 * 60 * 1000;

/**
 * Générer un jeton de session sécurisé.
 */
export function generateToken() {
    return randomBytes(TOKEN_BYTES).toString('hex');
}

/**
 * Vérifier le format d'un jeton.
 */
export function isValidToken(token) {
    return (
        typeof token === 'string' &&
        TOKEN_PATTERN.test(token)
    );
}

/**
 * Hacher un jeton avant son stockage.
 */
export function hashToken(token) {
    if (!isValidToken(token)) {
        throw new Error('Jeton de session invalide.');
    }

    return createHash('sha256')
        .update(token)
        .digest('hex');
}

/**
 * Générer la date d'expiration d'une session.
 */
export function generateExpirationDate() {
    return new Date(
        Date.now() + SESSION_DURATION_MS
    ).toISOString();
}

/**
 * Vérifier si une session est expirée.
 */
export function isTokenExpired(expiresAt) {
    if (typeof expiresAt !== 'string') {
        return true;
    }

    const expiration = Date.parse(expiresAt);

    if (!Number.isFinite(expiration)) {
        return true;
    }

    return Date.now() >= expiration;
}
