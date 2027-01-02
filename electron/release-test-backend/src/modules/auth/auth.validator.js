
/**
 * Normaliser un identifiant utilisateur.
 */
export function normalizeUsername(username) {
    if (typeof username !== 'string') {
        return '';
    }

    return username.trim().toLowerCase();
}

/**
 * Valider un identifiant utilisateur.
 */
export function validateUsername(username) {
    const normalized = normalizeUsername(username);

    if (normalized.length < 3 || normalized.length > 50) {
        return {
            valid: false,
            message: "L'identifiant doit contenir entre 3 et 50 caractères."
        };
    }

    if (!/^[a-z0-9._-]+$/.test(normalized)) {
        return {
            valid: false,
            message: "L'identifiant contient des caractères non autorisés."
        };
    }

    return {
        valid: true,
        value: normalized
    };
}

/**
 * Valider un nouveau mot de passe.
 */
export function validatePassword(password) {
    if (typeof password !== 'string' || password.length < 8) {
        return {
            valid: false,
            message: 'Le mot de passe doit contenir au moins 8 caractères.'
        };
    }

    if (Buffer.byteLength(password, 'utf8') > 72) {
        return {
            valid: false,
            message: 'Le mot de passe ne doit pas dépasser 72 octets.'
        };
    }

    return {
        valid: true
    };
}

/**
 * Valider les données de connexion.
 */
export function validateLogin(data = {}) {
    const usernameResult = validateUsername(data?.username);

    if (!usernameResult.valid) {
        return usernameResult;
    }

    if (
        typeof data?.password !== 'string' ||
        data.password.length === 0 ||
        Buffer.byteLength(data.password, 'utf8') > 72
    ) {
        return {
            valid: false,
            message: 'Mot de passe invalide.'
        };
    }

    return {
        valid: true,
        data: {
            username: usernameResult.value,
            password: data.password
        }
    };
}
