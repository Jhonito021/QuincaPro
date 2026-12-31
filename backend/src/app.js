
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import env from './config/env.js';

const app = express();

// Sécurité HTTP
app.use(helmet());

// Configuration CORS
app.use(cors({
    origin: env.FRONTEND_URL
}));

// Lecture des données JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Route principale
app.get('/', (req, res) => {
    res.status(200).json({
        application: env.APP_NAME,
        version: env.APP_VERSION,
        message: `Bienvenue sur le backend ${env.APP_NAME}`
    });
});

// Vérification de l'état du serveur
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        application: env.APP_NAME,
        version: env.APP_VERSION,
        status: 'online',
        environment: env.NODE_ENV,
        timestamp: new Date().toISOString()
    });
});

// Gestion des routes inexistantes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route introuvable'
    });
});

export default app;
