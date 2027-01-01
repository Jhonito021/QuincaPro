
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';

import env from './config/env.js';

import localSecurity from './middlewares/localSecurity.js';
import errorHandler from './middlewares/errorHandler.js';

// Initialisation Express
const app = express();

// Désactiver les informations sur Express
app.disable('x-powered-by');

// Protection des en-têtes HTTP
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            upgradeInsecureRequests: null
        }
    }
}));

// Sécurité du serveur local
app.use(localSecurity);

// Configuration CORS
app.use(cors({
    origin: env.FRONTEND_URL
}));

// Configuration des requêtes
app.use(express.json({
    limit: '1mb'
}));

app.use(express.urlencoded({
    extended: true,
    limit: '1mb'
}));

// Informations sur le serveur
function serverInfo(req, res) {

    return res.status(200).json({

        application: env.APP_NAME,

        version: env.APP_VERSION,

        message: `Bienvenue sur le backend ${env.APP_NAME}`

    });
}

// Informations API
app.get('/api', serverInfo);

// Vérification de l'état du serveur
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

// Distribution du frontend en production
if (env.IS_PRODUCTION) {

    const frontendDirectory = env.FRONTEND_DIST_PATH;

    const indexFile = path.join(
        frontendDirectory,
        'index.html'
    );

    // Vérifier la présence du frontend compilé
    if (!fs.existsSync(indexFile)) {

        throw new Error(
            `Frontend compilé introuvable : ${indexFile}`
        );
    }

    // Servir les fichiers statiques hors des routes API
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

    // Route principale en développement
    app.get('/', serverInfo);

}

// Gestion des routes inexistantes
app.use((req, res, next) => {

    const error = new Error('Route introuvable');

    error.statusCode = 404;

    next(error);
});

// Gestion centralisée des erreurs
app.use(errorHandler);

export default app;
