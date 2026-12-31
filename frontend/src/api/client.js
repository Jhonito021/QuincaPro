
import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL
        || 'http://127.0.0.1:3001/api',

    timeout: Number(
        import.meta.env.VITE_API_TIMEOUT || 10000
    ),

    headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
    }
});

// Intercepteur des requêtes
api.interceptors.request.use(
    (config) => {
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Intercepteur des réponses
api.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        let message = 'Une erreur inattendue est survenue.';

        if (error.code === 'ECONNABORTED') {
            message = 'Le serveur met trop de temps à répondre.';
        } else if (!error.response) {
            message = 'Le serveur local est inaccessible.';
        } else {
            message = error.response.data?.message || message;
        }

        error.userMessage = message;

        return Promise.reject(error);
    }
);

export default api;
