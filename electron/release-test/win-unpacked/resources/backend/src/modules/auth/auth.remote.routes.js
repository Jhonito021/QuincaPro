
import { Router } from 'express';

import * as authController from './auth.remote.controller.js';

import authRemote from '../../middlewares/auth.remote.js';

import {
    remoteLoginRateLimiter
} from '../../middlewares/loginRateLimiter.js';

const router = Router();

router.post(
    '/login',
    remoteLoginRateLimiter,
    authController.login
);

router.get(
    '/me',
    authRemote,
    authController.me
);

router.post(
    '/logout',
    authController.logout
);

export default router;
