
import axios from 'axios';

const api = axios.create({
    baseURL:
        import.meta.env.VITE_API_URL ||
        'http://127.0.0.1:3001/api',

    timeout:
        Number(import.meta.env.VITE_API_TIMEOUT) ||
        10000,

    headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
    }
});

let tokenProvider = () => null;
let unauthorizedHandler = () => {};

export function configureAuthInterceptors({
    getToken,
    onUnauthorized
} = {}) {
    tokenProvider = getToken || (() => null);

    unauthorizedHandler =
        onUnauthorized || (() => {});
}

api.interceptors.request.use(
    config => {
        const token = tokenProvider();

        const base = new URL(api.defaults.baseURL);

        const target = new URL(
            api.getUri(config),
            base
        );

        if (
            token &&
            target.origin === base.origin &&
            target.pathname.startsWith('/api/') &&
            target.pathname !== '/api/auth/login'
        ) {
            config.headers.Authorization =
                `Bearer ${token}`;
        } else {
            config.headers.delete('Authorization');
        }

        return config;
    },

    error => Promise.reject(error)
);

api.interceptors.response.use(
    response => response,

    error => {
        const status = error.response?.status;

        const requestUrl = error.config?.url || '';

        if (
            status === 401 &&
            !requestUrl.endsWith('/auth/login')
        ) {
            const currentToken = tokenProvider();

            const sentToken =
                error.config?.headers?.Authorization;

            if (
                currentToken &&
                sentToken === `Bearer ${currentToken}`
            ) {
                unauthorizedHandler();
            }
        }

        if (error.code === 'ECONNABORTED') {
            error.userMessage =
                'Le serveur met trop de temps à répondre.';

        } else if (!error.response) {
            error.userMessage =
                'Impossible de joindre le serveur local.';

        } else {
            error.userMessage =
                error.response.data?.message ||
                'Une erreur est survenue.';
        }

        return Promise.reject(error);
    }
);

export default api;
