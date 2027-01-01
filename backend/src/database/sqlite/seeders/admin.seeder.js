
import { randomUUID } from 'node:crypto';

import db from '../../../config/sqlite.js';

import {
    hashPassword
} from '../../../utils/password.js';

import {
    validateUsername,
    validatePassword
} from '../../../modules/auth/auth.validator.js';

import {
    createUser,
    countUsers
} from '../../../modules/auth/auth.local.repository.js';

async function seedAdmin() {
    try {
        if (countUsers() > 0) {
            console.log(
                '[Seeder] Initialisation refusée : des utilisateurs existent déjà.'
            );

            return;
        }

        const name = (
            process.env.ADMIN_NAME || 'Administrateur'
        ).trim();

        const username = process.env.ADMIN_USERNAME || 'admin';

        const password = process.env.ADMIN_PASSWORD;

        if (!name || name.length > 150) {
            throw new Error('Nom administrateur invalide.');
        }

        const usernameResult = validateUsername(username);

        if (!usernameResult.valid) {
            throw new Error(usernameResult.message);
        }

        const passwordResult = validatePassword(password);

        if (!passwordResult.valid) {
            throw new Error(passwordResult.message);
        }

        const passwordHash = await hashPassword(password);

        const initializeAdmin = db.transaction(() => {
            if (countUsers() > 0) {
                throw new Error(
                    'Des utilisateurs existent déjà.'
                );
            }

            return createUser({
                id: randomUUID(),
                name,
                username: usernameResult.value,
                password_hash: passwordHash,
                role: 'admin',
                is_active: 1
            });
        });

        const admin = initializeAdmin.immediate();

        console.log('[Seeder] Administrateur créé avec succès.');
        console.log('[Seeder] Nom :', admin.name);
        console.log('[Seeder] Identifiant :', admin.username);
        console.log('[Seeder] Rôle :', admin.role);

    } catch (error) {
        console.error('[Seeder] Erreur :', error.message);

        process.exitCode = 1;

    } finally {
        delete process.env.ADMIN_PASSWORD;

        if (db.open) {
            db.close();
        }
    }
}

await seedAdmin();
