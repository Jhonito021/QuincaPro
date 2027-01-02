
import { Router } from 'express';

import authRemote from '../../middlewares/auth.remote.js';

import {
    requirePermission
} from '../../middlewares/permission.js';

import {
    PERMISSIONS
} from '../../constants/permissions.js';

import * as controller from './products.remote.controller.js';

const router = Router();

router.use(authRemote);

router.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
});

router.get(
    '/',
    requirePermission(PERMISSIONS.PRODUCTS_VIEW),
    controller.index
);

router.get(
    '/active',
    requirePermission(PERMISSIONS.PRODUCTS_VIEW),
    controller.active
);

router.get(
    '/stats',
    requirePermission(PERMISSIONS.PRODUCTS_UPDATE),
    controller.stats
);

router.get(
    '/:id',
    requirePermission(PERMISSIONS.PRODUCTS_VIEW),
    controller.show
);

router.post(
    '/',
    requirePermission(PERMISSIONS.PRODUCTS_CREATE),
    controller.store
);

router.put(
    '/:id',
    requirePermission(PERMISSIONS.PRODUCTS_UPDATE),
    controller.update
);

router.patch(
    '/:id/status',
    requirePermission(PERMISSIONS.PRODUCTS_UPDATE),
    controller.changeStatus
);

router.delete(
    '/:id',
    requirePermission(PERMISSIONS.PRODUCTS_DELETE),
    controller.destroy
);

export default router;
