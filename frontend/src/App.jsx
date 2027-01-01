
import { ThemeProvider } from './contexts/ThemeContext.jsx';

import { AuthProvider } from './contexts/AuthContext.jsx';

import AppRouter from './routes/AppRouter.jsx';

import './App.css';

export default function App() {
    return (
        <ThemeProvider>
            <AuthProvider>
                <AppRouter />
            </AuthProvider>
        </ThemeProvider>
    );
}
