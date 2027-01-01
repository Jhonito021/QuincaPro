
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Adapter la politique CSP en développement
function quincaproCsp() {

    return {

        name: 'quincapro-csp',

        apply: 'serve',

        transformIndexHtml: {
            order: 'pre',

            handler(html) {

                return html.replace(
                    /<meta\s+http-equiv=["']Content-Security-Policy["'][^>]*>/i,
                    `<meta
                        http-equiv="Content-Security-Policy"
                        content="
                            default-src 'self';
                            script-src 'self' 'unsafe-inline';
                            style-src 'self' 'unsafe-inline';
                            img-src 'self' data: blob:;
                            font-src 'self' data:;
                            connect-src 'self'
                                http://127.0.0.1:3001
                                ws://localhost:5173;
                            object-src 'none';
                            base-uri 'self';
                            form-action 'self';
                        "
                    />`
                );
            }
        }
    };
}

export default defineConfig({

    plugins: [
        react(),
        quincaproCsp()
    ],

    // Chemins relatifs pour Electron
    base: './',

    // Serveur de développement
    server: {

        host: 'localhost',

        port: 5173,

        strictPort: true

    },

    // Configuration de compilation
    build: {

        outDir: 'dist',

        assetsDir: 'assets',

        emptyOutDir: true,

        sourcemap: false

    }

});
