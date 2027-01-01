
import {
    LayoutDashboard,
    Package,
    Tags,
    Ruler,
    ShoppingCart,
    Users,
    Truck,
    PackagePlus,
    Warehouse,
    ClipboardList,
    PackageX,
    Wallet,
    ChartNoAxesCombined,
    UserCog,
    RefreshCw,
    DatabaseBackup,
    Settings
} from 'lucide-react';

const ALL = ['admin', 'cashier'];

const ADMIN = ['admin'];

export const navigationGroups = [
    {
        title: 'Général',

        items: [
            {
                label: 'Tableau de bord',
                path: '/dashboard',
                icon: LayoutDashboard,
                roles: ALL
            }
        ]
    },

    {
        title: 'Gestion commerciale',

        items: [
            {
                label: 'Produits',
                path: '/products',
                icon: Package,
                roles: ALL
            },
            {
                label: 'Catégories',
                path: '/categories',
                icon: Tags,
                roles: ADMIN
            },
            {
                label: 'Unités',
                path: '/units',
                icon: Ruler,
                roles: ADMIN
            },
            {
                label: 'Ventes',
                path: '/sales',
                icon: ShoppingCart,
                roles: ALL
            },
            {
                label: 'Clients',
                path: '/customers',
                icon: Users,
                roles: ALL
            },
            {
                label: 'Fournisseurs',
                path: '/suppliers',
                icon: Truck,
                roles: ADMIN
            },
            {
                label: 'Approvisionnements',
                path: '/supplies',
                icon: PackagePlus,
                roles: ADMIN
            }
        ]
    },

    {
        title: 'Gestion des stocks',

        items: [
            {
                label: 'Stocks',
                path: '/stocks',
                icon: Warehouse,
                roles: ADMIN
            },
            {
                label: 'Inventaires',
                path: '/inventories',
                icon: ClipboardList,
                roles: ADMIN
            },
            {
                label: 'Pertes et casses',
                path: '/losses',
                icon: PackageX,
                roles: ADMIN
            }
        ]
    },

    {
        title: 'Analyses',

        items: [
            {
                label: 'Finances',
                path: '/finances',
                icon: Wallet,
                roles: ADMIN
            },
            {
                label: 'Rapports',
                path: '/reports',
                icon: ChartNoAxesCombined,
                roles: ADMIN
            }
        ]
    },

    {
        title: 'Administration',

        items: [
            {
                label: 'Utilisateurs',
                path: '/users',
                icon: UserCog,
                roles: ADMIN
            },
            {
                label: 'Synchronisation',
                path: '/sync',
                icon: RefreshCw,
                roles: ADMIN
            },
            {
                label: 'Sauvegardes',
                path: '/backups',
                icon: DatabaseBackup,
                roles: ADMIN
            },
            {
                label: 'Paramètres',
                path: '/settings',
                icon: Settings,
                roles: ADMIN
            }
        ]
    }
];

/**
 * Retourner uniquement les menus autorisés.
 */
export function getNavigationByRole(role) {
    return navigationGroups
        .map(group => ({
            ...group,

            items: group.items.filter(
                item => item.roles.includes(role)
            )
        }))
        .filter(group => group.items.length > 0);
}
