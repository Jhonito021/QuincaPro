
import api from '../../api/client.js';

let sessionToken = null;

/**
 * Enregistrer temporairement le jeton en mémoire.
 */
export function setToken(token) {
    sessionToken = token;
}

/**
 * Récupérer le jeton courant.
 */
export function getToken() {
    return sessionToken;
}

/**
 * Supprimer le jeton courant.
 */
export function clearToken() {
    sessionToken = null;
}

/**
 * Construire les en-têtes d'authentification.
 */
function authHeaders() {
    if (!sessionToken) {
        throw new Error('Authentification requise.');
    }

    return {
        Authorization: `Bearer ${sessionToken}`
    };
}

/**
 * Connecter un utilisateur.
 */
export async function login(username, password) {
    const response = await api.post('/auth/login', {
        username,
        password
    });

    const result = response.data.data;

    if (
        typeof result?.token !== 'string' ||
        !/^[a-f0-9]{64}$/.test(result.token) ||
        !result.user
    ) {
        throw new Error(
            'Réponse d’authentification invalide.'
        );
    }

    setToken(result.token);

    return {
        user: result.user,
        expires_at: result.expires_at
    };
}

/**
 * Récupérer l'utilisateur connecté.
 */
export async function me() {
    const response = await api.get('/auth/me', {
        headers: authHeaders()
    });

    return response.data.data;
}

/**
 * Déconnecter l'utilisateur.
 */
export async function logout() {
    if (!sessionToken) {
        return;
    }

    try {
        await api.post(
            '/auth/logout',
            {},
            {
                headers: authHeaders()
            }
        );
    } finally {
        clearToken();
    }
}

/**
 * Vérifier la présence d'un jeton en mémoire.
 */
export function hasToken() {
    return Boolean(sessionToken);
}

const authService = {
    login,
    logout,
    me,
    getToken,
    setToken,
    clearToken,
    hasToken
};

export default authService;
