
import { Router } from 'express';

import authRemote from '../../middlewares/auth.remote.js';

import {
    canViewUsers,
    canCreateUsers,
    canUpdateUsers,
    canChangeUserStatus,
    canResetUserPassword,
    canRevokeUserSessions,
    canDeleteUsers
} from '../../middlewares/permission.js';

import * as controller from './users.remote.controller.js';

const router = Router();

/**
 * Toutes les routes nécessitent une authentification.
 */
router.use(authRemote);

/**
 * Désactiver la mise en cache des réponses.
 */
router.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');

    next();
});

/**
 * GET /api/users
 * Liste des utilisateurs.
 */
router.get(
    '/',
    canViewUsers,
    controller.index
);

/**
 * GET /api/users/stats
 * Statistiques utilisateurs.
 */
router.get(
    '/stats',
    canViewUsers,
    controller.stats
);

/**
 * GET /api/users/:id
 * Détails d'un utilisateur.
 */
router.get(
    '/:id',
    canViewUsers,
    controller.show
);

/**
 * POST /api/users
 * Créer un utilisateur.
 */
router.post(
    '/',
    canCreateUsers,
    controller.store
);

/**
 * PUT /api/users/:id
 * Modifier un utilisateur.
 */
router.put(
    '/:id',
    canUpdateUsers,
    controller.update
);

/**
 * PATCH /api/users/:id/status
 * Activer ou désactiver un utilisateur.
 */
router.patch(
    '/:id/status',
    canChangeUserStatus,
    controller.changeStatus
);

/**
 * PATCH /api/users/:id/password
 * Réinitialiser le mot de passe.
 */
router.patch(
    '/:id/password',
    canResetUserPassword,
    controller.resetPassword
);

/**
 * POST /api/users/:id/revoke-sessions
 * Révoquer les sessions.
 */
router.post(
    '/:id/revoke-sessions',
    canRevokeUserSessions,
    controller.revokeSessions
);

/**
 * DELETE /api/users/:id
 * Supprimer logiquement un utilisateur.
 */
router.delete(
    '/:id',
    canDeleteUsers,
    controller.destroy
);

export default router;
