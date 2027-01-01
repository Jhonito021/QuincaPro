
import { useState } from 'react';

import {
    Navigate,
    useNavigate,
    useLocation
} from 'react-router-dom';

import {
    Hammer,
    UserRound,
    LockKeyhole,
    Eye,
    EyeOff,
    LogIn,
    LoaderCircle,
    AlertCircle,
    ShieldCheck,
    Package,
    ShoppingCart,
    ChartNoAxesCombined
} from 'lucide-react';

import useAuth from '../../hooks/useAuth.js';

import './LoginPage.css';

export default function LoginPage() {
    const navigate = useNavigate();

    const location = useLocation();

    const {
        login,
        loading,
        authenticating,
        isAuthenticated
    } = useAuth();

    const [username, setUsername] = useState('');

    const [password, setPassword] = useState('');

    const [showPassword, setShowPassword] =
        useState(false);

    const [error, setError] = useState('');

    const requestedPath =
        location.state?.from?.pathname;

    const destination =
        typeof requestedPath === 'string' &&
        requestedPath.startsWith('/') &&
        !requestedPath.startsWith('//') &&
        requestedPath !== '/login'
            ? requestedPath
            : '/dashboard';

    async function handleSubmit(event) {
        event.preventDefault();

        if (authenticating) {
            return;
        }

        setError('');

        if (!username.trim() || !password) {
            setError(
                'Veuillez renseigner tous les champs.'
            );

            return;
        }

        try {
            await login(username, password);

            setPassword('');

            navigate(destination, {
                replace: true
            });

        } catch (err) {
            setPassword('');

            setError(
                err.userMessage ||
                err.message ||
                'Impossible de se connecter.'
            );
        }
    }

    if (loading) {
        return (
            <div className="auth-loading">
                <LoaderCircle
                    size={32}
                    className="auth-spinner"
                />
                <p>Chargement...</p>
            </div>
        );
    }

    if (isAuthenticated) {
        return (
            <Navigate
                to={destination}
                replace
            />
        );
    }

    return (
        <main className="login-page">

            <section className="login-brand-panel">

                <div className="login-brand">
                    <div className="login-brand-icon">
                        <Hammer size={30} />
                    </div>

                    <span>QuincaPro</span>
                </div>

                <div className="login-brand-content">
                    <h1>
                        Gérez votre quincaillerie
                        <span> simplement.</span>
                    </h1>

                    <p>
                        Une solution complète pour
                        piloter votre activité
                        commerciale.
                    </p>

                    <div className="login-features">
                        <div>
                            <Package size={20} />
                            Gestion des produits et stocks
                        </div>

                        <div>
                            <ShoppingCart size={20} />
                            Gestion des ventes
                        </div>

                        <div>
                            <ChartNoAxesCombined size={20} />
                            Suivi des performances
                        </div>
                    </div>
                </div>

                <div className="login-brand-footer">
                    <ShieldCheck size={18} />

                    Fonctionnement hors ligne
                </div>

            </section>

            <section className="login-form-panel">

                <div className="login-form-container">

                    <div className="login-form-heading">
                        <h2>Bienvenue</h2>

                        <p>
                            Connectez-vous à votre
                            espace de travail.
                        </p>
                    </div>

                    {error && (
                        <div
                            className="login-error"
                            role="alert"
                        >
                            <AlertCircle size={19} />

                            <span>{error}</span>
                        </div>
                    )}

                    <form
                        className="login-form"
                        onSubmit={handleSubmit}
                    >

                        <div className="login-field">
                            <label htmlFor="username">
                                Identifiant
                            </label>

                            <div className="login-input">
                                <UserRound size={19} />

                                <input
                                    id="username"
                                    name="username"
                                    type="text"
                                    placeholder="Votre identifiant"
                                    value={username}
                                    onChange={event =>
                                        setUsername(
                                            event.target.value
                                        )
                                    }
                                    autoComplete="username"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    maxLength={50}
                                    disabled={authenticating}
                                    autoFocus
                                    required
                                />
                            </div>
                        </div>

                        <div className="login-field">
                            <label htmlFor="password">
                                Mot de passe
                            </label>

                            <div className="login-input">
                                <LockKeyhole size={19} />

                                <input
                                    id="password"
                                    name="password"
                                    type={
                                        showPassword
                                            ? 'text'
                                            : 'password'
                                    }
                                    placeholder="Votre mot de passe"
                                    value={password}
                                    onChange={event =>
                                        setPassword(
                                            event.target.value
                                        )
                                    }
                                    autoComplete="current-password"
                                    disabled={authenticating}
                                    required
                                />

                                <button
                                    type="button"
                                    className="login-password-toggle"
                                    onClick={() =>
                                        setShowPassword(
                                            previous => !previous
                                        )
                                    }
                                    aria-label={
                                        showPassword
                                            ? 'Masquer le mot de passe'
                                            : 'Afficher le mot de passe'
                                    }
                                    aria-pressed={showPassword}
                                >
                                    {showPassword
                                        ? <EyeOff size={19} />
                                        : <Eye size={19} />
                                    }
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="login-submit"
                            disabled={authenticating}
                        >
                            {authenticating ? (
                                <>
                                    <LoaderCircle
                                        size={20}
                                        className="auth-spinner"
                                    />

                                    Connexion en cours...
                                </>
                            ) : (
                                <>
                                    <LogIn size={20} />

                                    Se connecter
                                </>
                            )}
                        </button>

                    </form>

                    <div className="login-footer">
                        QuincaPro · Version {
                            import.meta.env.VITE_APP_VERSION ||
                            '1.0.0'
                        }
                    </div>

                </div>

            </section>

        </main>
    );
}
