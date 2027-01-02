
import api from '../../api/client.js';

const ENDPOINT = '/categories';

// Récupérer les catégories
export async function getCategories(filters = {}) {
    const response = await api.get(ENDPOINT, {
        params: filters
    });

    return {
        data: response.data.data,
        pagination: response.data.pagination
    };
}

// Récupérer les catégories actives
export async function getActiveCategories() {
    const response = await api.get(
        `${ENDPOINT}/active`
    );

    return response.data.data;
}

// Récupérer les statistiques
export async function getStats() {
    const response = await api.get(
        `${ENDPOINT}/stats`
    );

    return response.data.data;
}

// Récupérer une catégorie
export async function getCategory(id) {
    const response = await api.get(
        `${ENDPOINT}/${encodeURIComponent(id)}`
    );

    return response.data.data;
}

// Créer une catégorie
export async function createCategory(data) {
    const response = await api.post(
        ENDPOINT,
        data
    );

    return response.data.data;
}

// Modifier une catégorie
export async function updateCategory(id, data) {
    const response = await api.put(
        `${ENDPOINT}/${encodeURIComponent(id)}`,
        data
    );

    return response.data.data;
}

// Modifier le statut
export async function changeStatus(id, isActive) {
    const response = await api.patch(
        `${ENDPOINT}/${encodeURIComponent(id)}/status`,
        {
            is_active: isActive
        }
    );

    return response.data.data;
}

// Supprimer une catégorie
export async function deleteCategory(id) {
    const response = await api.delete(
        `${ENDPOINT}/${encodeURIComponent(id)}`
    );

    return response.data;
}

const categoriesService = {
    getCategories,
    getActiveCategories,
    getStats,
    getCategory,
    createCategory,
    updateCategory,
    changeStatus,
    deleteCategory
};

export default categoriesService;
