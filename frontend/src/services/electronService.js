
const electronService = {

    // Récupérer la passerelle Electron
    getBridge() {

        return typeof window !== 'undefined'
            ? window.quincapro ?? null
            : null;
    },

    // Vérifier si QuincaPro fonctionne dans Electron
    isDesktop() {

        return this.getBridge()?.isDesktop === true;
    },

    // Récupérer la plateforme
    getPlatform() {

        return this.getBridge()?.platform ?? 'web';
    },

    // Récupérer les versions Electron
    getVersions() {

        return this.getBridge()?.versions ?? null;
    },

    // Récupérer les informations de l'application
    async getAppInfo() {

        const bridge = this.getBridge();

        if (!bridge?.app?.getInfo) {

            return {
                name: import.meta.env.VITE_APP_NAME
                    || 'QuincaPro',

                version: import.meta.env.VITE_APP_VERSION
                    || '1.0.0',

                platform: 'web',
                architecture: null,
                isDevelopment: import.meta.env.DEV,
                isPackaged: false
            };
        }

        return await bridge.app.getInfo();
    },

    // Récupérer les chemins de stockage
    async getStoragePaths() {

        const bridge = this.getBridge();

        if (!bridge?.storage?.getPaths) {
            return null;
        }

        return await bridge.storage.getPaths();
    }

};

export default electronService;
