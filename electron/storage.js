
import { app } from 'electron';
import path from 'node:path';
import fs from 'node:fs';

// Dossier permanent de QuincaPro
export function getStorageDirectory() {

    return path.join(
        app.getPath('appData'),
        'QuincaPro'
    );
}

// Définition des chemins de stockage
export function getStoragePaths() {

    const root = getStorageDirectory();

    const data = path.join(root, 'data');
    const backups = path.join(root, 'backups');
    const exports = path.join(root, 'exports');
    const logs = path.join(root, 'logs');

    return Object.freeze({

        root,
        data,
        backups,
        exports,
        logs,

        database: path.join(
            data,
            'quincapro.sqlite'
        )

    });
}

// Initialisation des dossiers
export function initializeStorage() {

    const paths = getStoragePaths();

    const directories = [
        paths.root,
        paths.data,
        paths.backups,
        paths.exports,
        paths.logs
    ];

    for (const directory of directories) {

        fs.mkdirSync(directory, {
            recursive: true
        });

    }

    console.log(
        '[Stockage] Dossiers initialisés.'
    );

    console.log(
        `[Stockage] Emplacement : ${paths.root}`
    );

    return paths;
}

// Vérifier l'existence de la base de données
export function databaseExists() {

    return fs.existsSync(
        getStoragePaths().database
    );
}
