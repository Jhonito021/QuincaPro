
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Chargement de la configuration distante
dotenv.config({
    path: path.resolve(__dirname, '../../.env.remote')
});

// Validation des nombres entiers
const validateInteger = (name, defaultValue, min, max) => {
    const value = Number(process.env[name] || defaultValue);

    if (!Number.isInteger(value) || value < min || value > max) {
        throw new Error(`${name} invalide.`);
    }

    return value;
};

// Validation des variables obligatoires
const required = (name) => {
    const value = process.env[name];

    if (!value || !value.trim()) {
        throw new Error(`${name} est obligatoire.`);
    }

    return value;
};

// Configuration centralisée
const remoteEnv = Object.freeze({

    APP_NAME: process.env.APP_NAME || 'QuincaPro',

    APP_VERSION: process.env.APP_VERSION || '1.0.0',

    NODE_ENV: process.env.NODE_ENV || 'development',

    // Serveur distant
    REMOTE_HOST: process.env.REMOTE_HOST || '127.0.0.1',

    REMOTE_PORT: validateInteger(
        'REMOTE_PORT', 3002, 1, 65535
    ),

    // Base de données MySQL
    MYSQL_HOST: process.env.MYSQL_HOST || '127.0.0.1',

    MYSQL_PORT: validateInteger(
        'MYSQL_PORT', 3306, 1, 65535
    ),

    MYSQL_DATABASE: required('MYSQL_DATABASE'),

    MYSQL_USER: required('MYSQL_USER'),

    MYSQL_PASSWORD: process.env.MYSQL_PASSWORD ?? '',

    MYSQL_CONNECTION_LIMIT: validateInteger(
        'MYSQL_CONNECTION_LIMIT', 10, 1, 100
    ),

    // Configuration régionale
    APP_LANGUAGE: process.env.APP_LANGUAGE || 'fr',

    APP_CURRENCY: process.env.APP_CURRENCY || 'MGA',

    APP_TIMEZONE:
        process.env.APP_TIMEZONE || 'Indian/Antananarivo'

});

export default remoteEnv;
