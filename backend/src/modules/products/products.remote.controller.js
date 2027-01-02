
import * as service from './products.remote.service.js';

export async function index(req, res, next) {
    try {
        const result = await service.getProducts(
            req.user,
            req.query
        );

        return res.status(200).json({
            success: true,
            data: result.data,
            pagination: result.pagination
        });
    } catch (error) {
        next(error);
    }
}

export async function active(req, res, next) {
    try {
        const products = await service.getActiveProducts(
            req.user
        );

        return res.status(200).json({
            success: true,
            data: products
        });
    } catch (error) {
        next(error);
    }
}

export async function stats(req, res, next) {
    try {
        const statistics = await service.getStats(
            req.user
        );

        return res.status(200).json({
            success: true,
            data: statistics
        });
    } catch (error) {
        next(error);
    }
}

export async function show(req, res, next) {
    try {
        const product = await service.getProduct(
            req.user,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            data: product
        });
    } catch (error) {
        next(error);
    }
}

export async function store(req, res, next) {
    try {
        const product = await service.createProduct(
            req.user,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: 'Produit créé avec succès.',
            data: product
        });
    } catch (error) {
        next(error);
    }
}

export async function update(req, res, next) {
    try {
        const product = await service.updateProduct(
            req.user,
            req.params.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Produit modifié avec succès.',
            data: product
        });
    } catch (error) {
        next(error);
    }
}

export async function changeStatus(req, res, next) {
    try {
        const product = await service.changeStatus(
            req.user,
            req.params.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: product.is_active
                ? 'Produit activé avec succès.'
                : 'Produit désactivé avec succès.',
            data: product
        });
    } catch (error) {
        next(error);
    }
}

export async function destroy(req, res, next) {
    try {
        await service.deleteProduct(
            req.user,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: 'Produit supprimé avec succès.'
        });
    } catch (error) {
        next(error);
    }
}
