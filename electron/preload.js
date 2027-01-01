
const {
    contextBridge,
    ipcRenderer
} = require('electron');

// Passerelle sécurisée QuincaPro
contextBridge.exposeInMainWorld(
    'quincapro',

    Object.freeze({

        // Environnement
        isDesktop: true,

        platform: process.platform,

        // Versions
        versions: Object.freeze({

            electron: process.versions.electron,

            chrome: process.versions.chrome

        }),

        // Informations sur l'application
        app: Object.freeze({

            getInfo: () =>
                ipcRenderer.invoke('app:get-info')

        }),

        // Informations sur le stockage
        storage: Object.freeze({

            getPaths: () =>
                ipcRenderer.invoke('storage:get-paths')

        })

    })
);
