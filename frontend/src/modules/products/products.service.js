
import api from '../../api/client.js';

const ENDPOINT = '/products';

/**
 * Liste paginée des produits.
 */
export async function getProducts(filters = {}) {
    const response = await api.get(
        ENDPOINT,
        {
            params: filters
        }
    );

    return {
        data: response.data.data,
        pagination: response.data.pagination
    };
}

/**
 * Liste des produits actifs.
 */
export async function getActiveProducts() {
    const response = await api.get(
        `${ENDPOINT}/active`
    );

    return response.data.data;
}

/**
 * Statistiques des produits.
 */
export async function getStats() {
    const response = await api.get(
        `${ENDPOINT}/stats`
    );

    return response.data.data;
}

/**
 * Consultation d'un produit.
 */
export async function getProduct(id) {
    const response = await api.get(
        `${ENDPOINT}/${encodeURIComponent(id)}`
    );

    return response.data.data;
}

/**
 * Création d'un produit.
 */
export async function createProduct(data) {
    const response = await api.post(
        ENDPOINT,
        data
    );

    return response.data.data;
}

/**
 * Modification d'un produit.
 */
export async function updateProduct(id, data) {
    const response = await api.put(
        `${ENDPOINT}/${encodeURIComponent(id)}`,
        data
    );

    return response.data.data;
}

/**
 * Activation ou désactivation.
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
 * Suppression logique.
 */
export async function deleteProduct(id) {
    const response = await api.delete(
        `${ENDPOINT}/${encodeURIComponent(id)}`
    );

    return response.data;
}

const productsService = {
    getProducts,
    getActiveProducts,
    getStats,
    getProduct,
    createProduct,
    updateProduct,
    changeStatus,
    deleteProduct
};

export default productsService;
