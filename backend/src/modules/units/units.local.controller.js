
import * as service
    from './units.local.service.js';

/**
 * Liste des unités.
 *
 * GET /api/units
 */
export function index(req, res, next) {
    try {
        const result = service.getUnits(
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
 * Liste des unités actives.
 *
 * GET /api/units/active
 */
export function active(req, res, next) {
    try {
        const units = service.getActiveUnits(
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
 * Statistiques des unités.
 *
 * GET /api/units/stats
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
 * Consultation d'une unité.
 *
 * GET /api/units/:id
 */
export function show(req, res, next) {
    try {
        const unit = service.getUnit(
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
 * Création d'une unité.
 *
 * POST /api/units
 */
export function store(req, res, next) {
    try {
        const unit = service.createUnit(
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
 * Modification d'une unité.
 *
 * PUT /api/units/:id
 */
export function update(req, res, next) {
    try {
        const unit = service.updateUnit(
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
 * Activation ou désactivation.
 *
 * PATCH /api/units/:id/status
 */
export function changeStatus(req, res, next) {
    try {
        const unit = service.changeStatus(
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
 * Suppression logique.
 *
 * DELETE /api/units/:id
 */
export function destroy(req, res, next) {
    try {
        const result = service.deleteUnit(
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
