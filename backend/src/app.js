
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import env from './config/env.js';
import errorHandler from './middlewares/errorHandler.js';

const app = express();

// Sécurité
app.disable('x-powered-by');

app.use(helmet());

app.use(cors({
    origin: env.FRONTEND_URL
}));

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
        message: `Bienvenue sur le backend ${env.APP_NAME}`
    });
});

// Vérification de l'état du serveur local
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

// Gestion des routes introuvables
app.use((req, res, next) => {

    const error = new Error('Route introuvable');

    error.statusCode = 404;

    next(error);
});

// Gestion centralisée des erreurs
app.use(errorHandler);

export default app;
