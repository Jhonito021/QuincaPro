
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';

import env from './config/env.js';
import localSecurity from './middlewares/localSecurity.js';
import errorHandler from './middlewares/errorHandler.js';
import authRoutes from './modules/auth/auth.local.routes.js';
import usersRoutes from './modules/users/users.local.routes.js';
import categoriesLocalRoutes from './modules/categories/categories.local.routes.js';
import unitsLocalRoutes from './modules/units/units.local.routes.js';
import productsLocalRoutes from './modules/products/products.local.routes.js';

const app = express();

app.disable('x-powered-by');

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            upgradeInsecureRequests: null
        }
    }
}));

app.use(localSecurity);

app.use(cors({
    origin: env.FRONTEND_URL
}));

app.use(express.json({
    limit: '1mb'
}));

app.use(express.urlencoded({
    extended: true,
    limit: '1mb'
}));

function serverInfo(req, res) {
    return res.status(200).json({
        application: env.APP_NAME,
        version: env.APP_VERSION,
        message: `Bienvenue sur le backend ${env.APP_NAME}`
    });
}

/**
 * Informations du serveur.
 */
app.get('/api', serverInfo);

/**
 * État du serveur local.
 */
app.get('/api/health', (req, res) => {
    return res.status(200).json({
        success: true,
        application: env.APP_NAME,
        version: env.APP_VERSION,
        status: 'online',
        environment: env.NODE_ENV,
        timestamp: new Date().toISOString()
    });
});


// Module 01 — Authentification.
app.use('/api/auth', authRoutes);
// Module 02 — Utilisateurs.
app.use('/api/users', usersRoutes);
// Module 03 — Catégories et unités.
app.use('/api/categories', categoriesLocalRoutes);
app.use('/api/units', unitsLocalRoutes);
app.use('/api/products', productsLocalRoutes);


/**
 * Interface frontend en production.
 */
if (env.IS_PRODUCTION) {
    const frontendDirectory = env.FRONTEND_DIST_PATH;

    const indexFile = path.join(
        frontendDirectory,
        'index.html'
    );

    if (!fs.existsSync(indexFile)) {
        throw new Error(
            `Frontend compilé introuvable : ${indexFile}`
        );
    }

    const serveFrontend = express.static(
        frontendDirectory,
        {
            index: 'index.html',
            dotfiles: 'deny',
            redirect: false
        }
    );

    app.use((req, res, next) => {
        if (
            req.path === '/api' ||
            req.path.startsWith('/api/')
        ) {
            return next();
        }

        return serveFrontend(req, res, next);
    });

    console.log(
        `[Frontend] Interface disponible : ${env.LOCAL_ORIGIN}`
    );

} else {
    app.get('/', serverInfo);
}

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
