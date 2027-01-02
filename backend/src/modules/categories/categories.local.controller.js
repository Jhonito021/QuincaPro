
import * as service
    from './categories.local.service.js';

/**
 * Liste des catégories.
 *
 * GET /api/categories
 */
export function index(req, res, next) {
    try {
        const result = service.getCategories(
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
 * Liste des catégories actives.
 *
 * GET /api/categories/active
 */
export function active(req, res, next) {
    try {
        const categories =
            service.getActiveCategories(req.user);

        return res.status(200).json({
            success: true,
            data: categories
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Statistiques des catégories.
 *
 * GET /api/categories/stats
 */
export function stats(req, res, next) {
    try {
        const result = service.getStats(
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
 * Consultation d'une catégorie.
 *
 * GET /api/categories/:id
 */
export function show(req, res, next) {
    try {
        const category = service.getCategory(
            req.user,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            data: category
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Création d'une catégorie.
 *
 * POST /api/categories
 */
export function store(req, res, next) {
    try {
        const category = service.createCategory(
            req.user,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: 'Catégorie créée avec succès.',
            data: category
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Modification d'une catégorie.
 *
 * PUT /api/categories/:id
 */
export function update(req, res, next) {
    try {
        const category = service.updateCategory(
            req.user,
            req.params.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Catégorie modifiée avec succès.',
            data: category
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Activation ou désactivation.
 *
 * PATCH /api/categories/:id/status
 */
export function changeStatus(req, res, next) {
    try {
        const category = service.changeStatus(
            req.user,
            req.params.id,
            req.body
        );

        const message = category.is_active
            ? 'Catégorie activée avec succès.'
            : 'Catégorie désactivée avec succès.';

        return res.status(200).json({
            success: true,
            message,
            data: category
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * Suppression logique.
 *
 * DELETE /api/categories/:id
 */
export function destroy(req, res, next) {
    try {
        const result = service.deleteCategory(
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
