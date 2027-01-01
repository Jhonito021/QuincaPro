
import {
    useState,
    useEffect,
    useRef,
    useId
} from 'react';

import {
    KeyRound,
    UserRound,
    Eye,
    EyeOff,
    X,
    AlertTriangle,
    AlertCircle,
    LoaderCircle
} from 'lucide-react';

import usePermissions from '../../../hooks/usePermissions.js';

import {
    getInitialPasswordForm,
    validateResetPassword
} from '../users.validator.js';

function PasswordField({
    id,
    label,
    value,
    error,
    onChange,
    disabled,
    inputRef
}) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="user-form-field">
            <label htmlFor={id}>
                {label} <span>*</span>
            </label>

            <div
                className={
                    `user-form-input ${
                        error ? 'invalid' : ''
                    }`
                }
            >
                <KeyRound size={18} />

                <input
                    ref={inputRef}
                    id={id}
                    type={visible ? 'text' : 'password'}
                    value={value}
                    autoComplete="new-password"
                    placeholder="Minimum 8 caractères"
                    maxLength={72}
                    disabled={disabled}
                    required
                    aria-invalid={Boolean(error)}
                    aria-describedby={
                        error ? `${id}-error` : undefined
                    }
                    onChange={event =>
                        onChange(event.target.value)
                    }
                />

                <button
                    type="button"
                    className="user-password-toggle"
                    aria-label={
                        visible
                            ? `Masquer : ${label}`
                            : `Afficher : ${label}`
                    }
                    disabled={disabled}
                    onClick={() =>
                        setVisible(previous => !previous)
                    }
                >
                    {visible
                        ? <EyeOff size={18} />
                        : <Eye size={18} />}
                </button>
            </div>

            {error && (
                <span
                    id={`${id}-error`}
                    className="user-field-error"
                >
                    {error}
                </span>
            )}
        </div>
    );
}

function ResetPasswordContent({
    user,
    currentUser,
    saving,
    onClose,
    onSubmit
}) {
    const dialogRef = useRef(null);
    const passwordRef = useRef(null);
    const submittingRef = useRef(false);
    const mountedRef = useRef(false);

    const formId = useId();

    const [form, setForm] = useState(
        getInitialPasswordForm
    );

    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const busy = saving || submitting;

    const isSelf =
        user.id === currentUser?.id;

    useEffect(() => {
        mountedRef.current = true;

        const dialog = dialogRef.current;
        const previousFocus = document.activeElement;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        passwordRef.current?.focus();

        return () => {
            mountedRef.current = false;

            if (dialog?.open) {
                dialog.close();
            }

            if (previousFocus instanceof HTMLElement) {
                previousFocus.focus();
            }
        };
    }, []);

    function updateField(field, value) {
        setForm(previous => ({
            ...previous,
            [field]: value
        }));

        setErrors(previous => {
            const next = { ...previous };

            delete next[field];

            if (field === 'password') {
                delete next.password_confirmation;
            }

            return next;
        });

        setSubmitError(null);
    }

    function requestClose() {
        if (!busy && !submittingRef.current) {
            setForm(getInitialPasswordForm());
            onClose?.();
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (
            busy ||
            submittingRef.current ||
            !onSubmit
        ) {
            return;
        }

        const validation =
            validateResetPassword(form);

        if (!validation.valid) {
            setErrors(validation.errors);
            return;
        }

        setErrors({});
        setSubmitError(null);

        submittingRef.current = true;
        setSubmitting(true);

        try {
            const result = await onSubmit(
                user.id,
                validation.data.password,
                validation.data.password_confirmation
            );

            if (!mountedRef.current) {
                return;
            }

            if (result?.success === true) {
                setForm(getInitialPasswordForm());
                onClose?.();
                return;
            }

            setSubmitError(
                result?.message ||
                'Impossible de réinitialiser le mot de passe.'
            );

        } catch (error) {
            if (mountedRef.current) {
                setSubmitError(
                    error?.userMessage ||
                    error?.response?.data?.message ||
                    'Une erreur est survenue.'
                );
            }

        } finally {
            submittingRef.current = false;

            if (mountedRef.current) {
                setSubmitting(false);
            }
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="user-form-dialog"
            aria-labelledby={`${formId}-title`}
            onCancel={event => {
                event.preventDefault();
                requestClose();
            }}
        >
            <div className="user-form-modal">
                <header className="user-modal-header">
                    <div className="user-modal-icon warning">
                        <KeyRound size={25} />
                    </div>

                    <div className="user-modal-heading">
                        <h2 id={`${formId}-title`}>
                            Réinitialiser le mot de passe
                        </h2>

                        <p>
                            Définir un nouveau mot de passe.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="user-modal-close"
                        aria-label="Fermer"
                        onClick={requestClose}
                        disabled={busy}
                    >
                        <X size={21} />
                    </button>
                </header>

                <form
                    onSubmit={handleSubmit}
                    noValidate
                    aria-busy={busy}
                >
                    <div className="user-modal-body">
                        <div className="user-modal-target">
                            <div className="user-modal-target-icon">
                                <UserRound size={23} />
                            </div>

                            <div className="user-modal-target-info">
                                <strong>{user.name}</strong>

                                <span>@{user.username}</span>
                            </div>
                        </div>

                        {submitError && (
                            <div
                                className="user-form-alert"
                                role="alert"
                            >
                                <AlertCircle size={18} />

                                <span>{submitError}</span>
                            </div>
                        )}

                        <PasswordField
                            id={`${formId}-password`}
                            label="Nouveau mot de passe"
                            value={form.password}
                            error={errors.password}
                            inputRef={passwordRef}
                            disabled={busy}
                            onChange={value =>
                                updateField('password', value)
                            }
                        />

                        <PasswordField
                            id={`${formId}-confirmation`}
                            label="Confirmer le mot de passe"
                            value={form.password_confirmation}
                            error={errors.password_confirmation}
                            disabled={busy}
                            onChange={value =>
                                updateField(
                                    'password_confirmation',
                                    value
                                )
                            }
                        />

                        <div className="user-form-notice">
                            <AlertTriangle size={19} />

                            <span>
                                {isSelf
                                    ? 'Vous serez déconnecté après la réinitialisation de votre mot de passe.'
                                    : 'Toutes les sessions existantes de cet utilisateur seront révoquées.'}
                            </span>
                        </div>
                    </div>

                    <footer className="user-modal-footer">
                        <button
                            type="button"
                            className="user-modal-btn secondary"
                            disabled={busy}
                            onClick={requestClose}
                        >
                            Annuler
                        </button>

                        <button
                            type="submit"
                            className="user-modal-btn primary"
                            disabled={busy || !onSubmit}
                        >
                            {busy ? (
                                <LoaderCircle
                                    size={17}
                                    className="user-table-spinner"
                                />
                            ) : (
                                <KeyRound size={17} />
                            )}

                            {busy
                                ? 'Réinitialisation...'
                                : 'Réinitialiser'}
                        </button>
                    </footer>
                </form>
            </div>
        </dialog>
    );
}

export default function ResetPasswordModal({
    open = false,
    user = null,
    saving = false,
    onClose,
    onSubmit
}) {
    const {
        user: currentUser,
        canResetUserPassword
    } = usePermissions();

    if (
        !open ||
        !user?.id ||
        !canResetUserPassword
    ) {
        return null;
    }

    return (
        <ResetPasswordContent
            key={user.id}
            user={user}
            currentUser={currentUser}
            saving={saving}
            onClose={onClose}
            onSubmit={onSubmit}
        />
    );
}
