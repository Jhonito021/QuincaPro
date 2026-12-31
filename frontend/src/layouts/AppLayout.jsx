
import { useState } from 'react';

import {
    NavLink,
    Outlet
} from 'react-router-dom';

import {
    Hammer,
    LayoutDashboard,
    Package,
    Layers,
    Ruler,
    ShoppingCart,
    Users,
    Truck,
    PackagePlus,
    Warehouse,
    ClipboardList,
    PackageX,
    Wallet,
    ChartBar,
    Shield,
    RefreshCw,
    DatabaseBackup,
    Settings,
    PanelLeftClose,
    PanelLeftOpen,
    Sun,
    Moon,
    Monitor,
    UserCircle
} from 'lucide-react';

import { useTheme } from '../contexts/ThemeContext';

const menuGroups = [
    {
        title: 'Général',
        items: [
            {
                label: 'Tableau de bord',
                path: '/dashboard',
                icon: LayoutDashboard
            }
        ]
    },
    {
        title: 'Gestion commerciale',
        items: [
            {
                label: 'Articles',
                path: '/products',
                icon: Package
            },
            {
                label: 'Catégories',
                path: '/categories',
                icon: Layers
            },
            {
                label: 'Unités',
                path: '/units',
                icon: Ruler
            },
            {
                label: 'Ventes',
                path: '/sales',
                icon: ShoppingCart
            },
            {
                label: 'Clients',
                path: '/customers',
                icon: Users
            },
            {
                label: 'Fournisseurs',
                path: '/suppliers',
                icon: Truck
            },
            {
                label: 'Approvisionnements',
                path: '/supplies',
                icon: PackagePlus
            }
        ]
    },
    {
        title: 'Gestion des stocks',
        items: [
            {
                label: 'Stocks',
                path: '/stocks',
                icon: Warehouse
            },
            {
                label: 'Inventaires',
                path: '/inventories',
                icon: ClipboardList
            },
            {
                label: 'Pertes et casses',
                path: '/losses',
                icon: PackageX
            }
        ]
    },
    {
        title: 'Analyses',
        items: [
            {
                label: 'Finances',
                path: '/finances',
                icon: Wallet
            },
            {
                label: 'Rapports',
                path: '/reports',
                icon: ChartBar
            }
        ]
    },
    {
        title: 'Administration',
        items: [
            {
                label: 'Utilisateurs',
                path: '/users',
                icon: Shield
            },
            {
                label: 'Synchronisation',
                path: '/sync',
                icon: RefreshCw
            },
            {
                label: 'Sauvegardes',
                path: '/backups',
                icon: DatabaseBackup
            },
            {
                label: 'Paramètres',
                path: '/settings',
                icon: Settings
            }
        ]
    }
];

export default function AppLayout() {

    const [collapsed, setCollapsed] = useState(false);

    const {
        theme,
        setTheme
    } = useTheme();

    const appName =
        import.meta.env.VITE_APP_NAME || 'QuincaPro';

    const appVersion =
        import.meta.env.VITE_APP_VERSION || '1.0.0';

    const ThemeIcon = theme === 'system'
        ? Monitor
        : theme === 'dark'
            ? Moon
            : Sun;

    // Changer le thème
    function changeTheme() {

        const themes = ['light', 'dark', 'system'];

        const nextIndex =
            (themes.indexOf(theme) + 1) % themes.length;

        setTheme(themes[nextIndex]);
    }

    return (
        <div
            className={`app-layout ${
                collapsed ? 'sidebar-collapsed' : ''
            }`}
        >

            {/* BARRE LATÉRALE */}
            <aside className="app-sidebar">

                {/* Identité de l'application */}
                <div className="sidebar-brand">

                    <div className="sidebar-logo">
                        <Hammer size={26} />
                    </div>

                    {!collapsed && (
                        <div className="sidebar-brand-text">

                            <h2>{appName}</h2>

                            <span>
                                Gestion de quincaillerie
                            </span>

                        </div>
                    )}

                </div>

                {/* Navigation */}
                <nav
                    className="sidebar-navigation"
                    aria-label="Navigation principale"
                >

                    {menuGroups.map((group) => (

                        <div
                            className="sidebar-group"
                            key={group.title}
                        >

                            {!collapsed && (
                                <div className="sidebar-group-title">
                                    {group.title}
                                </div>
                            )}

                            {group.items.map((item) => {

                                const Icon = item.icon;

                                return (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        title={item.label}
                                        aria-label={item.label}
                                        className={({ isActive }) =>
                                            `sidebar-link ${
                                                isActive ? 'active' : ''
                                            }`
                                        }
                                    >

                                        <Icon size={20} />

                                        {!collapsed && (
                                            <span>
                                                {item.label}
                                            </span>
                                        )}

                                    </NavLink>
                                );
                            })}

                        </div>
                    ))}

                </nav>

                {/* Pied de la barre latérale */}
                <div className="sidebar-footer">

                    {!collapsed && (
                        <span>
                            {appName} — v{appVersion}
                        </span>
                    )}

                </div>

            </aside>

            {/* PARTIE PRINCIPALE */}
            <div className="app-main">

                {/* EN-TÊTE */}
                <header className="app-header">

                    <div className="header-left">

                        {/* Réduire ou agrandir le menu */}
                        <button
                            type="button"
                            className="header-icon-button"
                            onClick={() =>
                                setCollapsed(previous => !previous)
                            }
                            title="Afficher ou masquer le menu"
                            aria-label="Afficher ou masquer le menu"
                            aria-expanded={!collapsed}
                        >

                            {collapsed
                                ? <PanelLeftOpen size={22} />
                                : <PanelLeftClose size={22} />
                            }

                        </button>

                        <span className="header-app-name">
                            {appName}
                        </span>

                    </div>

                    <div className="header-right">

                        {/* Sélecteur de thème */}
                        <button
                            type="button"
                            className="header-icon-button"
                            onClick={changeTheme}
                            title="Changer le thème"
                            aria-label="Changer le thème"
                        >
                            <ThemeIcon size={21} />
                        </button>

                        {/* Profil utilisateur */}
                        <div className="header-user">

                            <UserCircle size={32} />

                            <div className="header-user-info">

                                <strong>
                                    Mode développement
                                </strong>

                                <span>
                                    Non connecté
                                </span>

                            </div>

                        </div>

                    </div>

                </header>

                {/* CONTENU DES MODULES */}
                <main className="app-content">
                    <Outlet />
                </main>

            </div>

        </div>
    );
}
