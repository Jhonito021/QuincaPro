
import { Router } from 'express';

import authRemote
    from '../../middlewares/auth.remote.js';

import { requirePermission }
    from '../../middlewares/permission.js';

import { PERMISSIONS }
    from '../../constants/permissions.js';

import * as controller
    from './categories.remote.controller.js';

const router = Router();

const canView = requirePermission(
    PERMISSIONS.CATEGORIES_VIEW
);

const canManage = requirePermission(
    PERMISSIONS.CATEGORIES_MANAGE
);

/**
 * Authentification obligatoire.
 */
router.use(authRemote);

/**
 * Désactivation du cache HTTP.
 */
router.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
});

/**
 * Liste des catégories.
 */
router.get(
    '/',
    canView,
    controller.index
);

/**
 * Liste des catégories actives.
 */
router.get(
    '/active',
    canView,
    controller.active
);

/**
 * Statistiques.
 */
router.get(
    '/stats',
    canManage,
    controller.stats
);

/**
 * Consultation d'une catégorie.
 */
router.get(
    '/:id',
    canView,
    controller.show
);

/**
 * Création.
 */
router.post(
    '/',
    canManage,
    controller.store
);

/**
 * Modification.
 */
router.put(
    '/:id',
    canManage,
    controller.update
);

/**
 * Activation ou désactivation.
 */
router.patch(
    '/:id/status',
    canManage,
    controller.changeStatus
);

/**
 * Suppression logique.
 */
router.delete(
    '/:id',
    canManage,
    controller.destroy
);

export default router;
