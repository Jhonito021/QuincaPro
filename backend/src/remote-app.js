
import express from 'express';
import helmet from 'helmet';

import env from './config/remote-env.js';
import pool from './config/mysql.js';

import errorHandler from './middlewares/errorHandler.js';
import authRoutes from './modules/auth/auth.remote.routes.js';
import usersRoutes from './modules/users/users.remote.routes.js';
import categoriesRemoteRoutes from './modules/categories/categories.remote.routes.js';
import unitsRemoteRoutes from './modules/units/units.remote.routes.js';
import productsRemoteRoutes from './modules/products/products.remote.routes.js';

const app = express();

app.disable('x-powered-by');

app.use(helmet());

app.use(express.json({
    limit: '1mb'
}));

app.use(express.urlencoded({
    extended: true,
    limit: '1mb'
}));

/**
 * Informations du serveur distant.
 */
app.get('/', (req, res) => {
    return res.status(200).json({
        application: env.APP_NAME,
        version: env.APP_VERSION,
        server: 'remote',
        message: 'Bienvenue sur le serveur distant QuincaPro.'
    });
});

/**
 * État du serveur distant.
 */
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

    } catch {
        return res.status(503).json({
            success: false,
            server: 'remote',
            status: 'degraded',
            database: 'disconnected',
            timestamp: new Date().toISOString()
        });
    }
});

// Module 01 — Authentification distante.
app.use('/api/auth', authRoutes);

// Module 02 — Utilisateurs distants.
app.use('/api/users', usersRoutes);

// Module 03 — Catégories et unités.
app.use('/api/categories', categoriesRemoteRoutes);
app.use('/api/units', unitsRemoteRoutes);
app.use('/api/products', productsRemoteRoutes);

/**
 * Routes introuvables.
 */
app.use((req, res, next) => {
    const error = new Error('Route introuvable');

    error.statusCode = 404;

    next(error);
});

/**
 * Gestion globale des erreurs.
 */
app.use(errorHandler);

export default app;
