
import 'dotenv/config';
import path from 'node:path';

const port = Number(process.env.LOCAL_PORT || 3001);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('LOCAL_PORT invalide.');
}

const host = process.env.LOCAL_HOST || '127.0.0.1';

if (host !== '127.0.0.1') {
    throw new Error('Le serveur local doit utiliser 127.0.0.1.');
}

const env = Object.freeze({

    // Application
    APP_NAME: process.env.APP_NAME || 'QuincaPro',
    APP_VERSION: process.env.APP_VERSION || '1.0.0',
    NODE_ENV: process.env.NODE_ENV || 'development',

    // Serveur local
    LOCAL_HOST: host,
    LOCAL_PORT: port,

    // Frontend
    FRONTEND_URL:
        process.env.FRONTEND_URL || 'http://localhost:5173',

    // Base de données SQLite
    SQLITE_PATH: path.resolve(
        process.env.SQLITE_PATH || './data/quincapro.sqlite'
    ),

    // Configuration régionale
    APP_LANGUAGE: process.env.APP_LANGUAGE || 'fr',
    APP_CURRENCY: process.env.APP_CURRENCY || 'MGA',
    APP_TIMEZONE:
        process.env.APP_TIMEZONE || 'Indian/Antananarivo'

});

export default env;
