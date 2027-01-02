
import { Router } from 'express';

import authRemote
    from '../../middlewares/auth.remote.js';

import { requirePermission }
    from '../../middlewares/permission.js';

import { PERMISSIONS }
    from '../../constants/permissions.js';

import * as controller
    from './units.remote.controller.js';

const router = Router();

const canView = requirePermission(
    PERMISSIONS.UNITS_VIEW
);

const canManage = requirePermission(
    PERMISSIONS.UNITS_MANAGE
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
 * Liste des unités.
 */
router.get(
    '/',
    canView,
    controller.index
);

/**
 * Liste des unités actives.
 */
router.get(
    '/active',
    canView,
    controller.active
);

/**
 * Statistiques des unités.
 */
router.get(
    '/stats',
    canManage,
    controller.stats
);

/**
 * Consultation d'une unité.
 */
router.get(
    '/:id',
    canView,
    controller.show
);

/**
 * Création d'une unité.
 */
router.post(
    '/',
    canManage,
    controller.store
);

/**
 * Modification d'une unité.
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
