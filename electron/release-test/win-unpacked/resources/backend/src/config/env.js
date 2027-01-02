
import 'dotenv/config';
import path from 'node:path';

// Validation du port local
const port = Number(process.env.LOCAL_PORT || 3001);

if (!Number.isInteger(port) || port < 1 || port > 65535) {

    throw new Error('LOCAL_PORT invalide.');
}

// Validation de l'adresse locale
const host = process.env.LOCAL_HOST || '127.0.0.1';

if (host !== '127.0.0.1') {

    throw new Error(
        'Le serveur local doit utiliser 127.0.0.1.'
    );
}

// Environnement
const nodeEnv = process.env.NODE_ENV || 'development';

const isProduction = nodeEnv === 'production';

// Adresse du serveur local
const localOrigin = `http://${host}:${port}`;

// Jeton de sécurité local
const localApiToken = process.env.LOCAL_API_TOKEN || '';

// Vérifier la présence du jeton en production
if (isProduction && !localApiToken) {

    throw new Error(
        'Le jeton de sécurité local est obligatoire en production.'
    );
}

// Vérifier le format du jeton
if (
    localApiToken &&
    !/^[a-f0-9]{64}$/.test(localApiToken)
) {

    throw new Error(
        'Le format du jeton de sécurité local est invalide.'
    );
}

// Configuration générale
const env = Object.freeze({

    APP_NAME: process.env.APP_NAME || 'QuincaPro',

    APP_VERSION: process.env.APP_VERSION || '1.0.0',

    NODE_ENV: nodeEnv,

    IS_PRODUCTION: isProduction,

    LOCAL_HOST: host,

    LOCAL_PORT: port,

    LOCAL_ORIGIN: localOrigin,

    LOCAL_API_TOKEN: localApiToken,

    LOCAL_API_TOKEN_REQUIRED:
        isProduction || Boolean(localApiToken),

    FRONTEND_URL: isProduction
        ? localOrigin
        : process.env.FRONTEND_URL || 'http://localhost:5173',

    FRONTEND_DIST_PATH: path.resolve(
        process.env.FRONTEND_DIST_PATH || '../frontend/dist'
    ),

    SQLITE_PATH: path.resolve(
        process.env.SQLITE_PATH || './data/quincapro.sqlite'
    ),

    APP_LANGUAGE: process.env.APP_LANGUAGE || 'fr',

    APP_CURRENCY: process.env.APP_CURRENCY || 'MGA',

    APP_TIMEZONE:
        process.env.APP_TIMEZONE || 'Indian/Antananarivo'

});

export default env;
