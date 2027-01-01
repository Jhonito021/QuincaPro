
import { rateLimit } from 'express-rate-limit';

const WINDOW_MS = 15 * 60 * 1000;

/**
 * Créer une protection contre les tentatives répétées.
 */
function createLoginLimiter(limit) {
    return rateLimit({
        windowMs: WINDOW_MS,

        limit,

        standardHeaders: 'draft-7',

        legacyHeaders: false,

        skipSuccessfulRequests: true,

        handler: (req, res) => {
            return res.status(429).json({
                success: false,

                message:
                    'Trop de tentatives de connexion. Veuillez réessayer plus tard.',

                timestamp: new Date().toISOString()
            });
        }
    });
}

/**
 * Protection de la connexion locale.
 */
export const localLoginRateLimiter =
    createLoginLimiter(5);

/**
 * Protection de la connexion distante.
 */
export const remoteLoginRateLimiter =
    createLoginLimiter(20);
