
import express from 'express';
import helmet from 'helmet';

import env from './config/remote-env.js';
import pool from './config/mysql.js';

import errorHandler from './middlewares/errorHandler.js';

const app = express();

// Sécurité
app.disable('x-powered-by');

app.use(helmet());

// Lecture des requêtes
app.use(express.json({ limit: '1mb' }));

app.use(express.urlencoded({
    extended: true,
    limit: '1mb'
}));

// Route principale
app.get('/', (req, res) => {
    return res.status(200).json({
        application: env.APP_NAME,
        version: env.APP_VERSION,
        server: 'remote',
        message: 'Bienvenue sur le serveur central QuincaPro'
    });
});

// Vérification de l'état du serveur distant
app.get('/api/health', async (req, res) => {

    try {

        await pool.query('SELECT 1');

        return res.status(200).json({
            success: true,
            application: env.APP_NAME,
            version: env.APP_VERSION,
            server: 'remote',
            status: 'online',
            database: 'connected',
            timestamp: new Date().toISOString()
        });

    } catch (error) {

        console.error('[MySQL Health]', error.code);

        return res.status(503).json({
            success: false,
            application: env.APP_NAME,
            server: 'remote',
            status: 'degraded',
            database: 'disconnected',
            timestamp: new Date().toISOString()
        });
    }
});

// Gestion des routes introuvables
app.use((req, res, next) => {

    const error = new Error('Route introuvable');

    error.statusCode = 404;

    next(error);
});

// Gestion centralisée des erreurs
app.use(errorHandler);

export default app;
