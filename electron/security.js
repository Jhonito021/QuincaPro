
import { randomBytes } from 'node:crypto';

// Jeton de sécurité conservé en mémoire
let localToken = null;

// Générer un nouveau jeton
export function generateLocalToken() {

    localToken = randomBytes(32).toString('hex');

    return localToken;
}

// Récupérer le jeton actuel
export function getLocalToken() {

    if (!localToken) {

        throw new Error(
            "Le jeton de sécurité local n'est pas initialisé."
        );
    }

    return localToken;
}

// Vérifier si un jeton existe
export function hasLocalToken() {

    return localToken !== null;
}

// Supprimer la référence au jeton
export function clearLocalToken() {

    localToken = null;
}
