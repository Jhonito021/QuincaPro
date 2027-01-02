
import api from '../../api/client.js';

const ENDPOINT = '/units';

// Récupérer les unités
export async function getUnits(filters = {}) {
    const response = await api.get(ENDPOINT, {
        params: filters
    });

    return {
        data: response.data.data,
        pagination: response.data.pagination
    };
}

// Récupérer les unités actives
export async function getActiveUnits() {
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

// Récupérer une unité
export async function getUnit(id) {
    const response = await api.get(
        `${ENDPOINT}/${encodeURIComponent(id)}`
    );

    return response.data.data;
}

// Créer une unité
export async function createUnit(data) {
    const response = await api.post(
        ENDPOINT,
        data
    );

    return response.data.data;
}

// Modifier une unité
export async function updateUnit(id, data) {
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

// Supprimer une unité
export async function deleteUnit(id) {
    const response = await api.delete(
        `${ENDPOINT}/${encodeURIComponent(id)}`
    );

    return response.data;
}

const unitsService = {
    getUnits,
    getActiveUnits,
    getStats,
    getUnit,
    createUnit,
    updateUnit,
    changeStatus,
    deleteUnit
};

export default unitsService;
