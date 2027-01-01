
import {
    HashRouter,
    Routes,
    Route,
    Navigate
} from 'react-router-dom';

import AppLayout from '../layouts/AppLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';

import LoginPage from '../modules/auth/LoginPage.jsx';
import UsersPage from '../modules/users/UsersPage.jsx';

import { ROLES } from '../constants/roles.js';

/**
 * Page provisoire pour les modules
 * qui ne sont pas encore développés.
 */
function PlaceholderPage({ title }) {
    return (
        <div className="placeholder-page">
            <h1>{title}</h1>

            <p>
                Ce module est en cours de développement.
            </p>
        </div>
    );
}

export default function AppRouter() {
    return (
        <HashRouter>
            <Routes>

                {/* Route publique */}

                <Route
                    path="/login"
                    element={<LoginPage />}
                />

                {/* Routes protégées */}

                <Route element={<ProtectedRoute />}>

                    <Route
                        path="/"
                        element={<AppLayout />}
                    >

                        {/* Redirection principale */}

                        <Route
                            index
                            element={
                                <Navigate
                                    to="/dashboard"
                                    replace
                                />
                            }
                        />

                        {/* Administrateur et Caissier */}

                        <Route
                            path="dashboard"
                            element={
                                <PlaceholderPage
                                    title="Tableau de bord"
                                />
                            }
                        />

                        <Route
                            path="products"
                            element={
                                <PlaceholderPage
                                    title="Produits"
                                />
                            }
                        />

                        <Route
                            path="sales"
                            element={
                                <PlaceholderPage
                                    title="Ventes"
                                />
                            }
                        />

                        <Route
                            path="customers"
                            element={
                                <PlaceholderPage
                                    title="Clients"
                                />
                            }
                        />

                        {/* Routes réservées à l'administrateur */}

                        <Route
                            element={
                                <ProtectedRoute
                                    roles={[ROLES.ADMIN]}
                                />
                            }
                        >

                            <Route
                                path="categories"
                                element={
                                    <PlaceholderPage
                                        title="Catégories"
                                    />
                                }
                            />

                            <Route
                                path="units"
                                element={
                                    <PlaceholderPage
                                        title="Unités"
                                    />
                                }
                            />

                            <Route
                                path="suppliers"
                                element={
                                    <PlaceholderPage
                                        title="Fournisseurs"
                                    />
                                }
                            />

                            <Route
                                path="supplies"
                                element={
                                    <PlaceholderPage
                                        title="Approvisionnements"
                                    />
                                }
                            />

                            <Route
                                path="stocks"
                                element={
                                    <PlaceholderPage
                                        title="Stocks"
                                    />
                                }
                            />

                            <Route
                                path="inventories"
                                element={
                                    <PlaceholderPage
                                        title="Inventaires"
                                    />
                                }
                            />

                            <Route
                                path="losses"
                                element={
                                    <PlaceholderPage
                                        title="Pertes et casses"
                                    />
                                }
                            />

                            <Route
                                path="finances"
                                element={
                                    <PlaceholderPage
                                        title="Finances"
                                    />
                                }
                            />

                            <Route
                                path="reports"
                                element={
                                    <PlaceholderPage
                                        title="Rapports"
                                    />
                                }
                            />

                            {/* Module 02 - Utilisateurs */}

                            <Route
                                path="users"
                                element={<UsersPage />}
                            />

                            <Route
                                path="sync"
                                element={
                                    <PlaceholderPage
                                        title="Synchronisation"
                                    />
                                }
                            />

                            <Route
                                path="backups"
                                element={
                                    <PlaceholderPage
                                        title="Sauvegardes"
                                    />
                                }
                            />

                            <Route
                                path="settings"
                                element={
                                    <PlaceholderPage
                                        title="Paramètres"
                                    />
                                }
                            />

                        </Route>

                    </Route>

                </Route>

                {/* Route inconnue */}

                <Route
                    path="*"
                    element={
                        <Navigate
                            to="/dashboard"
                            replace
                        />
                    }
                />

            </Routes>
        </HashRouter>
    );
}
