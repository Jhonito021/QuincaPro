
import {
    HashRouter,
    Routes,
    Route,
    Navigate
} from 'react-router-dom';

import AppLayout from '../layouts/AppLayout.jsx';

import LoginPage from '../modules/auth/LoginPage.jsx';

import ProtectedRoute from './ProtectedRoute.jsx';

function PlaceholderPage({ title }) {
    return (
        <div className="page-container">
            <h1>{title}</h1>

            <p>
                Ce module sera disponible prochainement.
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

                {/* Routes authentifiées */}

                <Route element={<ProtectedRoute />}>

                    <Route
                        path="/"
                        element={<AppLayout />}
                    >

                        <Route
                            index
                            element={
                                <Navigate
                                    to="/dashboard"
                                    replace
                                />
                            }
                        />

                        {/* Administrateur et caissier */}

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

                        {/* Administrateur uniquement */}

                        <Route
                            element={
                                <ProtectedRoute
                                    roles={['admin']}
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

                            <Route
                                path="users"
                                element={
                                    <PlaceholderPage
                                        title="Utilisateurs"
                                    />
                                }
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
