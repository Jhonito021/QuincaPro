
import {
    useState,
    useEffect,
    useRef,
    useId
} from 'react';

import {
    UserPlus,
    UserRoundPen,
    UserRound,
    ShieldCheck,
    ShoppingCart,
    KeyRound,
    Eye,
    EyeOff,
    X,
    Save,
    LoaderCircle,
    AlertCircle
} from 'lucide-react';

import {
    ROLES,
    getAvailableRoles
} from '../../../constants/roles.js';

import {
    getInitialUserForm,
    getEditUserForm,
    validateCreateUser,
    validateUpdateUser
} from '../users.validator.js';

import usePermissions from '../../../hooks/usePermissions.js';

function UserFormContent({
    mode,
    user,
    onClose,
    onSubmit,
    saving,
    currentUser
}) {
    const isEdit = mode === 'edit';

    const isSelf =
        isEdit && user?.id === currentUser?.id;

    const [form, setForm] = useState(() =>
        isEdit
            ? getEditUserForm(user)
            : getInitialUserForm()
    );

    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState(null);

    const [submitting, setSubmitting] = useState(false);

    const [showPassword, setShowPassword] = useState(false);

    const [showConfirmation, setShowConfirmation] =
        useState(false);

    const dialogRef = useRef(null);
    const nameRef = useRef(null);
    const submittingRef = useRef(false);

    const formId = useId();

    const roles = getAvailableRoles();

    const busy = saving || submitting;

    /**
     * Ouverture du dialogue natif.
     */
    useEffect(() => {
        const dialog = dialogRef.current;
        const previousFocus = document.activeElement;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        nameRef.current?.focus();

        return () => {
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

        const validation = isEdit
            ? validateUpdateUser(form)
            : validateCreateUser(form);

        if (!validation.valid) {
            setErrors(validation.errors);
            return;
        }

        setErrors({});
        setSubmitError(null);

        const payload = {
            ...validation.data
        };

        // Empêcher la modification de son propre rôle.
        if (isSelf) {
            delete payload.role;
        }

        submittingRef.current = true;
        setSubmitting(true);

        try {
            const result = await onSubmit(payload);

            if (result?.success === true) {
                setForm(previous => ({
                    ...previous,
                    password: '',
                    password_confirmation: ''
                }));

                onClose?.();
                return;
            }

            setSubmitError(
                result?.message ||
                "Impossible d'enregistrer l'utilisateur."
            );

        } catch (error) {
            setSubmitError(
                error?.userMessage ||
                error?.response?.data?.message ||
                "Une erreur est survenue pendant l'enregistrement."
            );

        } finally {
            submittingRef.current = false;
            setSubmitting(false);
        }
    }

    const HeaderIcon = isEdit
        ? UserRoundPen
        : UserPlus;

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
                    <div className="user-modal-icon">
                        <HeaderIcon size={25} />
                    </div>

                    <div className="user-modal-heading">
                        <h2 id={`${formId}-title`}>
                            {isEdit
                                ? "Modifier l'utilisateur"
                                : 'Nouvel utilisateur'}
                        </h2>

                        <p>
                            {isEdit
                                ? 'Mettre à jour les informations du compte.'
                                : 'Créer un nouveau compte QuincaPro.'}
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
                        {submitError && (
                            <div
                                className="user-form-alert"
                                role="alert"
                            >
                                <AlertCircle size={18} />

                                <span>{submitError}</span>
                            </div>
                        )}

                        {/* Nom complet */}

                        <div className="user-form-field">
                            <label htmlFor={`${formId}-name`}>
                                Nom complet <span>*</span>
                            </label>

                            <div
                                className={
                                    `user-form-input ${
                                        errors.name ? 'invalid' : ''
                                    }`
                                }
                            >
                                <UserRound size={18} />

                                <input
                                    ref={nameRef}
                                    id={`${formId}-name`}
                                    type="text"
                                    value={form.name}
                                    placeholder="Ex. Jean Rakoto"
                                    maxLength={150}
                                    autoComplete="name"
                                    disabled={busy}
                                    required
                                    aria-invalid={Boolean(errors.name)}
                                    aria-describedby={
                                        errors.name
                                            ? `${formId}-name-error`
                                            : undefined
                                    }
                                    onChange={event =>
                                        updateField(
                                            'name',
                                            event.target.value
                                        )
                                    }
                                />
                            </div>

                            {errors.name && (
                                <span
                                    id={`${formId}-name-error`}
                                    className="user-field-error"
                                >
                                    {errors.name}
                                </span>
                            )}
                        </div>

                        {/* Identifiant */}

                        <div className="user-form-field">
                            <label htmlFor={`${formId}-username`}>
                                Identifiant <span>*</span>
                            </label>

                            <div
                                className={
                                    `user-form-input ${
                                        errors.username
                                            ? 'invalid'
                                            : ''
                                    }`
                                }
                            >
                                <UserRound size={18} />

                                <input
                                    id={`${formId}-username`}
                                    type="text"
                                    value={form.username}
                                    placeholder="Ex. jean.rakoto"
                                    maxLength={50}
                                    autoComplete="off"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    disabled={busy}
                                    required
                                    aria-invalid={
                                        Boolean(errors.username)
                                    }
                                    aria-describedby={
                                        errors.username
                                            ? `${formId}-username-error`
                                            : undefined
                                    }
                                    onChange={event =>
                                        updateField(
                                            'username',
                                            event.target.value
                                        )
                                    }
                                />
                            </div>

                            {errors.username ? (
                                <span
                                    id={`${formId}-username-error`}
                                    className="user-field-error"
                                >
                                    {errors.username}
                                </span>
                            ) : (
                                <small>
                                    Utilisé pour se connecter à QuincaPro.
                                </small>
                            )}
                        </div>

                        {/* Rôle */}

                        <fieldset
                            className="user-form-roles"
                            disabled={busy || isSelf}
                        >
                            <legend>
                                Rôle <span>*</span>
                            </legend>

                            {roles.map(role => {
                                const RoleIcon =
                                    role.value === ROLES.ADMIN
                                        ? ShieldCheck
                                        : ShoppingCart;

                                return (
                                    <label
                                        key={role.value}
                                        className={
                                            `user-role-option ${
                                                form.role === role.value
                                                    ? 'selected'
                                                    : ''
                                            }`
                                        }
                                    >
                                        <input
                                            type="radio"
                                            name={`${formId}-role`}
                                            value={role.value}
                                            checked={
                                                form.role === role.value
                                            }
                                            onChange={() =>
                                                updateField(
                                                    'role',
                                                    role.value
                                                )
                                            }
                                        />

                                        <div className="user-role-option-icon">
                                            <RoleIcon size={21} />
                                        </div>

                                        <div className="user-role-option-content">
                                            <strong>
                                                {role.label}
                                            </strong>

                                            <small>
                                                {role.description}
                                            </small>
                                        </div>
                                    </label>
                                );
                            })}

                            {errors.role && (
                                <span className="user-field-error">
                                    {errors.role}
                                </span>
                            )}

                            {isSelf && (
                                <small className="user-form-hint">
                                    Vous ne pouvez pas modifier
                                    votre propre rôle.
                                </small>
                            )}
                        </fieldset>

                        {/* Mot de passe : création uniquement */}

                        {!isEdit && (
                            <>
                                <div className="user-form-field">
                                    <label htmlFor={`${formId}-password`}>
                                        Mot de passe <span>*</span>
                                    </label>

                                    <div
                                        className={
                                            `user-form-input ${
                                                errors.password
                                                    ? 'invalid'
                                                    : ''
                                            }`
                                        }
                                    >
                                        <KeyRound size={18} />

                                        <input
                                            id={`${formId}-password`}
                                            type={
                                                showPassword
                                                    ? 'text'
                                                    : 'password'
                                            }
                                            value={form.password}
                                            placeholder="Minimum 8 caractères"
                                            autoComplete="new-password"
                                            maxLength={72}
                                            disabled={busy}
                                            required
                                            aria-invalid={
                                                Boolean(errors.password)
                                            }
                                            aria-describedby={
                                                errors.password
                                                    ? `${formId}-password-error`
                                                    : undefined
                                            }
                                            onChange={event =>
                                                updateField(
                                                    'password',
                                                    event.target.value
                                                )
                                            }
                                        />

                                        <button
                                            type="button"
                                            className="user-password-toggle"
                                            aria-label={
                                                showPassword
                                                    ? 'Masquer le mot de passe'
                                                    : 'Afficher le mot de passe'
                                            }
                                            disabled={busy}
                                            onClick={() =>
                                                setShowPassword(value => !value)
                                            }
                                        >
                                            {showPassword
                                                ? <EyeOff size={18} />
                                                : <Eye size={18} />}
                                        </button>
                                    </div>

                                    {errors.password && (
                                        <span
                                            id={`${formId}-password-error`}
                                            className="user-field-error"
                                        >
                                            {errors.password}
                                        </span>
                                    )}
                                </div>

                                <div className="user-form-field">
                                    <label htmlFor={`${formId}-confirmation`}>
                                        Confirmer le mot de passe <span>*</span>
                                    </label>

                                    <div
                                        className={
                                            `user-form-input ${
                                                errors.password_confirmation
                                                    ? 'invalid'
                                                    : ''
                                            }`
                                        }
                                    >
                                        <KeyRound size={18} />

                                        <input
                                            id={`${formId}-confirmation`}
                                            type={
                                                showConfirmation
                                                    ? 'text'
                                                    : 'password'
                                            }
                                            value={form.password_confirmation}
                                            placeholder="Confirmer le mot de passe"
                                            autoComplete="new-password"
                                            maxLength={72}
                                            disabled={busy}
                                            required
                                            aria-invalid={
                                                Boolean(errors.password_confirmation)
                                            }
                                            aria-describedby={
                                                errors.password_confirmation
                                                    ? `${formId}-confirmation-error`
                                                    : undefined
                                            }
                                            onChange={event =>
                                                updateField(
                                                    'password_confirmation',
                                                    event.target.value
                                                )
                                            }
                                        />

                                        <button
                                            type="button"
                                            className="user-password-toggle"
                                            aria-label={
                                                showConfirmation
                                                    ? 'Masquer la confirmation'
                                                    : 'Afficher la confirmation'
                                            }
                                            disabled={busy}
                                            onClick={() =>
                                                setShowConfirmation(
                                                    value => !value
                                                )
                                            }
                                        >
                                            {showConfirmation
                                                ? <EyeOff size={18} />
                                                : <Eye size={18} />}
                                        </button>
                                    </div>

                                    {errors.password_confirmation && (
                                        <span
                                            id={`${formId}-confirmation-error`}
                                            className="user-field-error"
                                        >
                                            {errors.password_confirmation}
                                        </span>
                                    )}
                                </div>

                                <label className="user-active-option">
                                    <input
                                        type="checkbox"
                                        checked={form.is_active}
                                        disabled={busy}
                                        onChange={event =>
                                            updateField(
                                                'is_active',
                                                event.target.checked
                                            )
                                        }
                                    />

                                    <div>
                                        <strong>Compte actif</strong>

                                        <small>
                                            Autoriser immédiatement
                                            la connexion.
                                        </small>
                                    </div>
                                </label>

                                {errors.is_active && (
                                    <span className="user-field-error">
                                        {errors.is_active}
                                    </span>
                                )}
                            </>
                        )}

                        {isEdit && (
                            <div className="user-form-notice">
                                <AlertCircle size={18} />

                                <span>
                                    La modification du rôle ou de
                                    l'identifiant peut entraîner
                                    la déconnexion des sessions
                                    existantes.
                                </span>
                            </div>
                        )}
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
                                <Save size={17} />
                            )}

                            {busy
                                ? 'Enregistrement...'
                                : isEdit
                                    ? 'Enregistrer'
                                    : "Créer l'utilisateur"}
                        </button>
                    </footer>
                </form>
            </div>
        </dialog>
    );
}

export default function UserFormModal({
    open = false,
    mode = 'create',
    user = null,
    saving = false,
    onClose,
    onSubmit
}) {
    const {
        user: currentUser,
        canCreateUsers,
        canUpdateUsers
    } = usePermissions();

    if (!open) {
        return null;
    }

    if (!['create', 'edit'].includes(mode)) {
        return null;
    }

    if (mode === 'create' && !canCreateUsers) {
        return null;
    }

    if (
        mode === 'edit' &&
        (!canUpdateUsers || !user?.id)
    ) {
        return null;
    }

    return (
        <UserFormContent
            key={`${mode}-${user?.id ?? 'new'}`}
            mode={mode}
            user={user}
            saving={saving}
            currentUser={currentUser}
            onClose={onClose}
            onSubmit={onSubmit}
        />
    );
}
