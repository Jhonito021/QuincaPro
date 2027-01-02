
import {
    authenticate
} from '../modules/auth/auth.remote.service.js';

import {
    isValidToken
} from '../utils/token.js';

/**
 * Extraire le jeton Bearer.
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

    return isValidToken(match[1])
        ? match[1]
        : null;
}

/**
 * Protéger une route distante.
 */
export default async function authRemote(req, res, next) {
    try {
        const token = extractBearerToken(req);

        if (!token) {
            const error = new Error(
                'Authentification requise.'
            );

            error.statusCode = 401;

            return next(error);
        }

        const authentication = await authenticate(token);

        req.user = authentication.user;
        req.session = authentication.session;
        req.authToken = token;

        return next();

    } catch (error) {
        return next(error);
    }
}
