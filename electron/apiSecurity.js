
import {
    getLocalToken,
    hasLocalToken
} from './security.js';

import { getLocalOrigin } from './backend.js';

// Sessions déjà configurées
const configuredSessions = new WeakSet();

// Configurer la protection des requêtes API
export function configureApiSecurity(mainWindow) {

    if (!mainWindow || mainWindow.isDestroyed()) {

        throw new Error(
            'Fenêtre Electron invalide.'
        );
    }

    const webContents = mainWindow.webContents;

    const electronSession = webContents.session;

    if (configuredSessions.has(electronSession)) {

        return;
    }

    const allowedOrigin = getLocalOrigin();

    const allowedWebContentsId = webContents.id;

    // Filtrer les requêtes destinées au serveur local
    const filter = {

        urls: [
            `${allowedOrigin}/*`
        ]

    };

    electronSession.webRequest.onBeforeSendHeaders(

        filter,

        (details, callback) => {

            const requestHeaders = {
                ...details.requestHeaders
            };

            // Supprimer tout jeton fourni par le frontend
            for (const header of Object.keys(requestHeaders)) {

                if (
                    header.toLowerCase() ===
                    'x-quincapro-token'
                ) {

                    delete requestHeaders[header];

                }
            }

            const requestUrl = new URL(details.url);

            const requestPath =
                requestUrl.pathname.toLowerCase();

            const isApiRequest =
                requestPath === '/api' ||
                requestPath.startsWith('/api/');

            // Vérifier la destination
            if (
                requestUrl.origin !== allowedOrigin ||
                !isApiRequest
            ) {

                return callback({
                    requestHeaders
                });
            }

            // Vérifier la fenêtre émettrice
            if (
                details.webContentsId !==
                allowedWebContentsId
            ) {

                return callback({
                    cancel: true
                });
            }

            // Vérifier la disponibilité du jeton
            if (!hasLocalToken()) {

                return callback({
                    cancel: true
                });
            }

            // Ajouter automatiquement le jeton
            requestHeaders['X-QuincaPro-Token'] =
                getLocalToken();

            return callback({
                requestHeaders
            });
        }
    );

    configuredSessions.add(electronSession);

    // Nettoyer la configuration à la fermeture
    webContents.once('destroyed', () => {

        electronSession.webRequest
            .onBeforeSendHeaders(null);

        configuredSessions.delete(electronSession);

    });

    console.log(
        '[Sécurité] Protection HTTP locale initialisée.'
    );
}
