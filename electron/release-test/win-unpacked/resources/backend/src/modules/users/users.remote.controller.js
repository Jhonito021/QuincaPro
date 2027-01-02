
import * as service from './users.remote.service.js';

/**
 * Récupérer la liste des utilisateurs.
 */
export async function index(req, res, next) {
    try {
        const result = await service.getUsers(
            req.user,
            req.query
        );

        return res.status(200).json({
            success: true,
            data: result.data,
            pagination: result.pagination
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Récupérer les statistiques.
 */
export async function stats(req, res, next) {
    try {
        const result = await service.getStats(
            req.user
        );

        return res.status(200).json({
            success: true,
            data: result
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Récupérer les détails d'un utilisateur.
 */
export async function show(req, res, next) {
    try {
        const user = await service.getUser(
            req.user,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            data: user
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Créer un utilisateur.
 */
export async function store(req, res, next) {
    try {
        const user = await service.createUser(
            req.user,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: 'Utilisateur créé avec succès.',
            data: user
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Modifier un utilisateur.
 */
export async function update(req, res, next) {
    try {
        const user = await service.updateUser(
            req.user,
            req.params.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Utilisateur modifié avec succès.',
            data: user
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Activer ou désactiver un utilisateur.
 */
export async function changeStatus(
    req,
    res,
    next
) {
    try {
        const user = await service.changeStatus(
            req.user,
            req.params.id,
            req.body
        );

        const message = user.is_active
            ? 'Utilisateur activé avec succès.'
            : 'Utilisateur désactivé avec succès.';

        return res.status(200).json({
            success: true,
            message,
            data: user
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Réinitialiser le mot de passe.
 */
export async function resetPassword(
    req,
    res,
    next
) {
    try {
        const result = await service.resetPassword(
            req.user,
            req.params.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: result.message,
            data: {
                revoked_sessions:
                    result.revoked_sessions
            }
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Révoquer les sessions.
 */
export async function revokeSessions(
    req,
    res,
    next
) {
    try {
        const result = await service.revokeSessions(
            req.user,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: result.message,
            data: {
                revoked_sessions:
                    result.revoked_sessions
            }
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Supprimer logiquement un utilisateur.
 */
export async function destroy(req, res, next) {
    try {
        const result = await service.deleteUser(
            req.user,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: result.message
        });

    } catch (error) {
        return next(error);
    }
}
