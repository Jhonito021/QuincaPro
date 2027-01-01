
import api from '../../api/client.js';

const ENDPOINT = '/users';

/**
 * Récupérer les utilisateurs.
 */
export async function getUsers({
    page = 1,
    limit = 20,
    search = '',
    role = '',
    status = 'all'
} = {}) {
    const response = await api.get(ENDPOINT, {
        params: {
            page,
            limit,
            search,
            role,
            status
        }
    });

    return {
        data: response.data.data,
        pagination: response.data.pagination
    };
}

/**
 * Récupérer les statistiques.
 */
export async function getStats() {
    const response = await api.get(
        `${ENDPOINT}/stats`
    );

    return response.data.data;
}

/**
 * Récupérer un utilisateur.
 */
export async function getUser(id) {
    const response = await api.get(
        `${ENDPOINT}/${encodeURIComponent(id)}`
    );

    return response.data.data;
}

/**
 * Créer un utilisateur.
 */
export async function createUser(data) {
    const response = await api.post(
        ENDPOINT,
        {
            name: data.name,
            username: data.username,
            password: data.password,
            role: data.role,
            is_active: data.is_active ?? true
        }
    );

    return response.data.data;
}

/**
 * Modifier un utilisateur.
 */
export async function updateUser(id, data) {
    const payload = {};

    const allowedFields = [
        'name',
        'username',
        'role'
    ];

    for (const field of allowedFields) {
        if (Object.hasOwn(data, field)) {
            payload[field] = data[field];
        }
    }

    const response = await api.put(
        `${ENDPOINT}/${encodeURIComponent(id)}`,
        payload
    );

    return response.data.data;
}

/**
 * Activer ou désactiver un utilisateur.
 */
export async function changeStatus(id, isActive) {
    const response = await api.patch(
        `${ENDPOINT}/${encodeURIComponent(id)}/status`,
        {
            is_active: isActive
        }
    );

    return response.data.data;
}

/**
 * Réinitialiser le mot de passe.
 */
export async function resetPassword(
    id,
    password,
    passwordConfirmation
) {
    const response = await api.patch(
        `${ENDPOINT}/${encodeURIComponent(id)}/password`,
        {
            password,
            password_confirmation: passwordConfirmation
        }
    );

    return response.data;
}

/**
 * Révoquer les sessions.
 */
export async function revokeSessions(id) {
    const response = await api.post(
        `${ENDPOINT}/${encodeURIComponent(id)}/revoke-sessions`
    );

    return response.data;
}

/**
 * Supprimer logiquement un utilisateur.
 */
export async function deleteUser(id) {
    const response = await api.delete(
        `${ENDPOINT}/${encodeURIComponent(id)}`
    );

    return response.data;
}

const usersService = {
    getUsers,
    getStats,
    getUser,
    createUser,
    updateUser,
    changeStatus,
    resetPassword,
    revokeSessions,
    deleteUser
};

export default usersService;
