
import * as service
    from './categories.remote.service.js';

/**
 * GET /api/categories
 */
export async function index(req, res, next) {
    try {
        const result = await service.getCategories(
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
 * GET /api/categories/active
 */
export async function active(req, res, next) {
    try {
        const categories =
            await service.getActiveCategories(
                req.user
            );

        return res.status(200).json({
            success: true,
            data: categories
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * GET /api/categories/stats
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
 * GET /api/categories/:id
 */
export async function show(req, res, next) {
    try {
        const category = await service.getCategory(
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
 * POST /api/categories
 */
export async function store(req, res, next) {
    try {
        const category =
            await service.createCategory(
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
 * PUT /api/categories/:id
 */
export async function update(req, res, next) {
    try {
        const category =
            await service.updateCategory(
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
 * PATCH /api/categories/:id/status
 */
export async function changeStatus(req, res, next) {
    try {
        const category = await service.changeStatus(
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
 * DELETE /api/categories/:id
 */
export async function destroy(req, res, next) {
    try {
        const result =
            await service.deleteCategory(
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
