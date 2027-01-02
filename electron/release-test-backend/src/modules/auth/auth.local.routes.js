
import { Router } from 'express';

import * as authController from './auth.local.controller.js';

import authLocal from '../../middlewares/auth.local.js';

import {
    localLoginRateLimiter
} from '../../middlewares/loginRateLimiter.js';

const router = Router();

/**
 * Connexion utilisateur.
 */
router.post(
    '/login',
    localLoginRateLimiter,
    authController.login
);

/**
 * Informations de l'utilisateur connecté.
 */
router.get(
    '/me',
    authLocal,
    authController.me
);

/**
 * Déconnexion utilisateur.
 */
router.post(
    '/logout',
    authController.logout
);

export default router;
