
import * as service
    from './units.remote.service.js';

/**
 * GET /api/units
 */
export async function index(req, res, next) {
    try {
        const result = await service.getUnits(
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
 * GET /api/units/active
 */
export async function active(req, res, next) {
    try {
        const units = await service.getActiveUnits(
            req.user
        );

        return res.status(200).json({
            success: true,
            data: units
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * GET /api/units/stats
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
 * GET /api/units/:id
 */
export async function show(req, res, next) {
    try {
        const unit = await service.getUnit(
            req.user,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            data: unit
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * POST /api/units
 */
export async function store(req, res, next) {
    try {
        const unit = await service.createUnit(
            req.user,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: 'Unité créée avec succès.',
            data: unit
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * PUT /api/units/:id
 */
export async function update(req, res, next) {
    try {
        const unit = await service.updateUnit(
            req.user,
            req.params.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Unité modifiée avec succès.',
            data: unit
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * PATCH /api/units/:id/status
 */
export async function changeStatus(req, res, next) {
    try {
        const unit = await service.changeStatus(
            req.user,
            req.params.id,
            req.body
        );

        const message = unit.is_active
            ? 'Unité activée avec succès.'
            : 'Unité désactivée avec succès.';

        return res.status(200).json({
            success: true,
            message,
            data: unit
        });

    } catch (error) {
        return next(error);
    }
}

/**
 * DELETE /api/units/:id
 */
export async function destroy(req, res, next) {
    try {
        const result = await service.deleteUnit(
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
