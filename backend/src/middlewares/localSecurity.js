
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

export default function localSecurity(req, res, next) {

    const remoteAddress = req.socket.remoteAddress;

    // Refuser les connexions non locales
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

    // Vérifier l'origine de la requête
    const origin = req.headers.origin;

    if (origin && !allowedOrigins.has(origin)) {

        return res.status(403).json({
            success: false,
            message: 'Origine non autorisée.'
        });
    }

    // Empêcher la mise en cache des réponses API
    res.setHeader(
        'Cache-Control',
        'no-store'
    );

    // Empêcher la détection automatique du type MIME
    res.setHeader(
        'X-Content-Type-Options',
        'nosniff'
    );

    next();
}
