
import { ThemeProvider } from './contexts/ThemeContext';
import AppRouter from './routes/AppRouter';

import './App.css';

export default function App() {
    return (
        <ThemeProvider>
            <AppRouter />
        </ThemeProvider>
    );
}
