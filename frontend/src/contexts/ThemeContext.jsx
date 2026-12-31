
import {
    createContext,
    useContext,
    useEffect,
    useState
} from 'react';

const ThemeContext = createContext(null);

const STORAGE_KEY = 'quincapro-theme';

const VALID_THEMES = ['light', 'dark', 'system'];

const DEFAULT_THEME = VALID_THEMES.includes(
    import.meta.env.VITE_APP_THEME
)
    ? import.meta.env.VITE_APP_THEME
    : 'system';

// Récupérer le thème enregistré
function getSavedTheme() {
    try {
        const savedTheme = localStorage.getItem(STORAGE_KEY);

        return VALID_THEMES.includes(savedTheme)
            ? savedTheme
            : DEFAULT_THEME;
    } catch {
        return DEFAULT_THEME;
    }
}

// Détecter le thème du système
function getSystemTheme() {
    return window.matchMedia(
        '(prefers-color-scheme: dark)'
    ).matches
        ? 'dark'
        : 'light';
}

// Fournisseur du contexte
export function ThemeProvider({ children }) {

    const [theme, setThemeState] = useState(getSavedTheme);

    const [systemTheme, setSystemTheme] = useState(
        getSystemTheme
    );

    const resolvedTheme = theme === 'system'
        ? systemTheme
        : theme;

    // Détecter les changements du thème Windows
    useEffect(() => {

        const mediaQuery = window.matchMedia(
            '(prefers-color-scheme: dark)'
        );

        const handleChange = (event) => {
            setSystemTheme(
                event.matches ? 'dark' : 'light'
            );
        };

        mediaQuery.addEventListener(
            'change',
            handleChange
        );

        return () => {
            mediaQuery.removeEventListener(
                'change',
                handleChange
            );
        };

    }, []);

    // Appliquer le thème
    useEffect(() => {

        document.documentElement.setAttribute(
            'data-theme',
            resolvedTheme
        );

    }, [resolvedTheme]);

    // Enregistrer la préférence
    useEffect(() => {

        try {
            localStorage.setItem(STORAGE_KEY, theme);
        } catch {
            console.warn(
                'Impossible de sauvegarder le thème.'
            );
        }

    }, [theme]);

    // Modifier le thème
    function setTheme(newTheme) {

        if (!VALID_THEMES.includes(newTheme)) {
            return;
        }

        setThemeState(newTheme);
    }

    // Basculer entre clair et sombre
    function toggleTheme() {

        setTheme(
            resolvedTheme === 'dark'
                ? 'light'
                : 'dark'
        );
    }

    return (
        <ThemeContext.Provider
            value={{
                theme,
                resolvedTheme,
                setTheme,
                toggleTheme,
                isDark: resolvedTheme === 'dark'
            }}
        >
            {children}
        </ThemeContext.Provider>
    );
}

// Hook personnalisé
export function useTheme() {

    const context = useContext(ThemeContext);

    if (!context) {
        throw new Error(
            'useTheme doit être utilisé dans ThemeProvider.'
        );
    }

    return context;
}
