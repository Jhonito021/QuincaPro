
import { timingSafeEqual } from 'node:crypto';

import env from '../config/env.js';

// Adresses locales autorisées
const allowedAddresses = new Set([
    '127.0.0.1',
    '::1',
    '::ffff:127.0.0.1'
]);

// Hôtes HTTP autorisés
const allowedHosts = new Set([
    `127.0.0.1:${env.LOCAL_PORT}`,
    `localhost:${env.LOCAL_PORT}`
]);

// Origines autorisées
const allowedOrigins = new Set([
    env.FRONTEND_URL
]);

// Vérification sécurisée du jeton
function isValidToken(token) {

    if (
        typeof token !== 'string' ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {

        return false;
    }

    const receivedToken = Buffer.from(
        token,
        'hex'
    );

    const expectedToken = Buffer.from(
        env.LOCAL_API_TOKEN,
        'hex'
    );

    if (
        receivedToken.length !== expectedToken.length
    ) {

        return false;
    }

    return timingSafeEqual(
        receivedToken,
        expectedToken
    );
}

// Middleware de sécurité locale
export default function localSecurity(req, res, next) {

    const remoteAddress = req.socket.remoteAddress;

    // Vérifier l'adresse de connexion
    if (!allowedAddresses.has(remoteAddress)) {

        return res.status(403).json({

            success: false,

            message: 'Connexion non autorisée.'

        });
    }

    // Vérifier l'hôte HTTP
    const host = req.headers.host?.toLowerCase();

    if (!allowedHosts.has(host)) {

        return res.status(403).json({

            success: false,

            message: 'Hôte non autorisé.'

        });
    }

    // Vérifier l'origine
    const origin = req.headers.origin;

    if (origin && !allowedOrigins.has(origin)) {

        return res.status(403).json({

            success: false,

            message: 'Origine non autorisée.'

        });
    }

    // Protection des réponses HTTP
    res.setHeader(
        'Cache-Control',
        'no-store'
    );

    res.setHeader(
        'X-Content-Type-Options',
        'nosniff'
    );

    // Identifier les routes API
    const requestPath = req.path.toLowerCase();

    const isApiRequest =
        requestPath === '/api' ||
        requestPath.startsWith('/api/');

    // Vérifier le jeton pour les routes API
    if (
        isApiRequest &&
        env.LOCAL_API_TOKEN_REQUIRED &&
        req.method !== 'OPTIONS'
    ) {

        const token = req.headers['x-quincapro-token'];

        if (!isValidToken(token)) {

            return res.status(403).json({

                success: false,

                message: 'Accès à l’API non autorisé.'

            });
        }
    }

    next();
}
