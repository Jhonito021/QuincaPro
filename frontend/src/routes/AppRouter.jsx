import {
    HashRouter,
    Routes,
    Route,
    Navigate
} from 'react-router-dom';

import AppLayout from '../layouts/AppLayout';

// Page temporaire
function PlaceholderPage({ title }) {
    return (
        <div>
            <h1>{title}</h1>

            <p style={{
                marginTop: '8px',
                color: 'var(--color-text-secondary)'
            }}>
                Ce module sera disponible prochainement.
            </p>
        </div>
    );
}

// Routeur principal
export default function AppRouter() {
    return (
        <HashRouter>
            <Routes>

                {/* Page de connexion */}
                <Route
                    path="/login"
                    element={<PlaceholderPage title="Connexion" />}
                />

                {/* Interface principale */}
                <Route path="/" element={<AppLayout />}>

                    <Route
                        index
                        element={<Navigate to="/dashboard" replace />}
                    />

                    {/* Tableau de bord */}
                    <Route
                        path="dashboard"
                        element={<PlaceholderPage title="Tableau de bord" />}
                    />

                    {/* Gestion commerciale */}
                    <Route
                        path="products"
                        element={<PlaceholderPage title="Articles" />}
                    />

                    <Route
                        path="categories"
                        element={<PlaceholderPage title="Catégories" />}
                    />

                    <Route
                        path="units"
                        element={<PlaceholderPage title="Unités" />}
                    />

                    <Route
                        path="sales"
                        element={<PlaceholderPage title="Ventes" />}
                    />

                    <Route
                        path="customers"
                        element={<PlaceholderPage title="Clients" />}
                    />

                    <Route
                        path="suppliers"
                        element={<PlaceholderPage title="Fournisseurs" />}
                    />

                    <Route
                        path="supplies"
                        element={
                            <PlaceholderPage title="Approvisionnements" />
                        }
                    />

                    {/* Gestion des stocks */}
                    <Route
                        path="stocks"
                        element={<PlaceholderPage title="Stocks" />}
                    />

                    <Route
                        path="inventories"
                        element={<PlaceholderPage title="Inventaires" />}
                    />

                    <Route
                        path="losses"
                        element={
                            <PlaceholderPage title="Pertes et casses" />
                        }
                    />

                    {/* Analyses */}
                    <Route
                        path="finances"
                        element={<PlaceholderPage title="Finances" />}
                    />

                    <Route
                        path="reports"
                        element={<PlaceholderPage title="Rapports" />}
                    />

                    {/* Administration */}
                    <Route
                        path="users"
                        element={<PlaceholderPage title="Utilisateurs" />}
                    />

                    <Route
                        path="sync"
                        element={
                            <PlaceholderPage title="Synchronisation" />
                        }
                    />

                    <Route
                        path="backups"
                        element={<PlaceholderPage title="Sauvegardes" />}
                    />

                    <Route
                        path="settings"
                        element={<PlaceholderPage title="Paramètres" />}
                    />

                </Route>

                {/* Routes inexistantes */}
                <Route
                    path="*"
                    element={<Navigate to="/dashboard" replace />}
                />

            </Routes>
        </HashRouter>
    );
}