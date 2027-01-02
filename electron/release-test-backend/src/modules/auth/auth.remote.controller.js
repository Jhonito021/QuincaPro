
import * as authService from './auth.remote.service.js';

import {
    extractBearerToken
} from '../../middlewares/auth.remote.js';

/**
 * Connexion distante.
 */
export async function login(req, res, next) {
    try {
        const result = await authService.login(
            req.body
        );

        res.set('Cache-Control', 'no-store');

        return res.status(200).json({
            success: true,
            message: 'Connexion réussie.',
            data: result
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Informations de l'utilisateur connecté.
 */
export function me(req, res, next) {
    try {
        res.set('Cache-Control', 'no-store');

        return res.status(200).json({
            success: true,
            data: req.user
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Déconnexion distante.
 */
export async function logout(req, res, next) {
    try {
        const token = extractBearerToken(req);

        const result = await authService.logout(token);

        res.set('Cache-Control', 'no-store');

        return res.status(200).json(result);

    } catch (error) {
        return next(error);
    }
}
