
// Middleware de gestion centralisée des erreurs
export default function errorHandler(error, req, res, next) {

    if (res.headersSent) {
        return next(error);
    }

    const requestedStatus = Number(
        error.statusCode || error.status || 500
    );

    const statusCode =
        Number.isInteger(requestedStatus) &&
        requestedStatus >= 400 &&
        requestedStatus <= 599
            ? requestedStatus
            : 500;

    let message = 'Une erreur interne est survenue.';

    // Gestion des erreurs HTTP
    switch (statusCode) {

        case 400:
            message = 'Requête invalide.';
            break;

        case 401:
            message = 'Authentification requise.';
            break;

        case 403:
            message = 'Accès non autorisé.';
            break;

        case 404:
            message = 'Ressource introuvable.';
            break;

        case 409:
            message = 'Conflit de données.';
            break;

        case 413:
            message = 'Requête trop volumineuse.';
            break;

        case 422:
            message = 'Données invalides.';
            break;

        case 429:
            message = 'Trop de requêtes.';
            break;

        case 503:
            message = 'Service temporairement indisponible.';
            break;

        default:
            if (statusCode < 500) {
                message = 'Impossible de traiter la requête.';
            }
    }

    // Journalisation des erreurs internes
    if (statusCode >= 500) {
        console.error('[Erreur API]', {
            method: req.method,
            path: req.path,
            status: statusCode,
            code: error.code || 'INTERNAL_ERROR'
        });
    }

    // Réponse standardisée
    return res.status(statusCode).json({
        success: false,
        message,
        timestamp: new Date().toISOString()
    });
}
