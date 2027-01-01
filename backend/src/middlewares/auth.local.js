
import {
    authenticate
} from '../modules/auth/auth.local.service.js';

import {
    isValidToken
} from '../utils/token.js';

/**
 * Extraire le jeton Bearer de la requête.
 */
export function extractBearerToken(req) {
    const authorization = req.headers.authorization;

    if (typeof authorization !== 'string') {
        return null;
    }

    const match = authorization.match(
        /^Bearer ([a-f0-9]{64})$/i
    );

    if (!match) {
        return null;
    }

    const token = match[1];

    return isValidToken(token) ? token : null;
}

/**
 * Protéger une route locale.
 */
export default function authLocal(req, res, next) {
    try {
        const token = extractBearerToken(req);

        if (!token) {
            const error = new Error(
                'Authentification requise.'
            );

            error.statusCode = 401;

            return next(error);
        }

        const authentication = authenticate(token);

        req.user = authentication.user;

        req.session = authentication.session;

        req.authToken = token;

        return next();

    } catch (error) {
        return next(error);
    }
}
