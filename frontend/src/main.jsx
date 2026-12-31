
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import './index.css';

import App from './App.jsx';

// Configuration générale du document
document.documentElement.lang =
    import.meta.env.VITE_APP_LANGUAGE || 'fr';

document.title =
    import.meta.env.VITE_APP_NAME || 'QuincaPro';

// Initialisation de React
const rootElement = document.getElementById('root');

if (!rootElement) {
    throw new Error(
        "Impossible d'initialiser QuincaPro."
    );
}

createRoot(rootElement).render(
    <StrictMode>
        <App />
    </StrictMode>
);
