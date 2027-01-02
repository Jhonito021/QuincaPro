
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

/**
 * Hacher un mot de passe.
 */
export async function hashPassword(password) {
    if (typeof password !== 'string' || password.length === 0) {
        throw new Error('Mot de passe invalide.');
    }

    if (bcrypt.truncates(password)) {
        throw new Error(
            'Le mot de passe ne doit pas dépasser 72 octets.'
        );
    }

    return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Vérifier un mot de passe.
 */
export async function verifyPassword(password, passwordHash) {
    if (
        typeof password !== 'string' ||
        typeof passwordHash !== 'string' ||
        !password ||
        !passwordHash ||
        bcrypt.truncates(password)
    ) {
        return false;
    }

    return bcrypt.compare(password, passwordHash);
}
