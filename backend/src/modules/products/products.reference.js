
import { randomUUID } from 'node:crypto';

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const PRODUCT_REFERENCE_PREFIX = 'ART';

export function generateProductReference(id) {
    if (
        typeof id !== 'string' ||
        !UUID_REGEX.test(id)
    ) {
        throw new TypeError(
            'Identifiant du produit invalide.'
        );
    }

    return `${PRODUCT_REFERENCE_PREFIX}-${id.toUpperCase()}`;
}

export function createProductIdentity() {
    const id = randomUUID();

    return {
        id,
        reference: generateProductReference(id)
    };
}

export function isValidProductReference(reference) {
    if (typeof reference !== 'string') {
        return false;
    }

    return /^ART-[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/.test(
        reference
    );
}
