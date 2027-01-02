
import {
    useState,
    useEffect,
    useRef
} from 'react';

import {
    Ruler,
    X,
    Save,
    LoaderCircle,
    AlertCircle
} from 'lucide-react';

import usePermissions from '../../../hooks/usePermissions.js';

import {
    PERMISSIONS
} from '../../../constants/permissions.js';

import {
    validateCreateUnit,
    validateUpdateUnit,
    getInitialUnitForm,
    getEditUnitForm
} from '../units.validator.js';

export default function UnitFormModal({
    open = false,
    mode = 'create',
    unit = null,
    saving = false,
    onClose,
    onSubmit
}) {
    const { can } = usePermissions();

    const canManage = can(
        PERMISSIONS.UNITS_MANAGE
    );

    const isEdit = mode === 'edit';

    const visible =
        open &&
        canManage &&
        (!isEdit || Boolean(unit?.id));

    const dialogRef = useRef(null);
    const submittingRef = useRef(false);

    const [form, setForm] = useState(
        getInitialUnitForm
    );

    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const busy = saving || submitting;

    useEffect(() => {
        if (!visible) {
            return;
        }

        setForm(
            isEdit
                ? getEditUnitForm(unit)
                : getInitialUnitForm()
        );

        setErrors({});
        setSubmitError(null);
    }, [visible, isEdit, unit]);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) {
            return;
        }

        if (!visible) {
            if (dialog.open) {
                dialog.close();
            }

            return;
        }

        const previousFocus = document.activeElement;

        if (!dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog.open) {
                dialog.close();
            }

            if (
                previousFocus instanceof HTMLElement &&
                previousFocus.isConnected
            ) {
                previousFocus.focus();
            }
        };
    }, [visible]);

    function handleClose() {
        if (!busy && !submittingRef.current) {
            onClose?.();
        }
    }

    function updateField(field, value) {
        setForm(previous => ({
            ...previous,
            [field]: value
        }));

        setErrors(previous => ({
            ...previous,
            [field]: undefined
        }));

        setSubmitError(null);
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (
            !visible ||
            !canManage ||
            busy ||
            submittingRef.current ||
            !onSubmit
        ) {
            return;
        }

        const result = isEdit
            ? validateUpdateUnit(form)
            : validateCreateUnit(form);

        if (!result.valid) {
            setErrors(result.errors || {});
            setSubmitError(result.message);
            return;
        }

        submittingRef.current = true;
        setSubmitting(true);
        setErrors({});
        setSubmitError(null);

        try {
            const response = await onSubmit(result.data);

            if (response?.success === true) {
                onClose?.();
                return;
            }

            setErrors(response?.errors || {});

            setSubmitError(
                response?.message ||
                'Impossible d’enregistrer l’unité.'
            );
        } catch (error) {
            setSubmitError(
                error?.userMessage ||
                'Une erreur est survenue.'
            );
        } finally {
            submittingRef.current = false;
            setSubmitting(false);
        }
    }

    function fieldError(field) {
        const value = errors[field];

        return Array.isArray(value)
            ? value.join(' ')
            : value;
    }

    return (
        <dialog
            ref={dialogRef}
            className="catalog-modal"
            aria-labelledby="unit-form-title"
            onCancel={event => {
                event.preventDefault();
                handleClose();
            }}
        >
            <form
                className="catalog-modal-form"
                onSubmit={handleSubmit}
                noValidate
            >
                <div className="catalog-modal-header">
                    <div className="catalog-modal-heading">
                        <div className="catalog-modal-icon">
                            <Ruler size={24} />
                        </div>

                        <div>
                            <h2 id="unit-form-title">
                                {isEdit
                                    ? 'Modifier l’unité'
                                    : 'Nouvelle unité'}
                            </h2>

                            <p>
                                {isEdit
                                    ? 'Modifier les informations de l’unité.'
                                    : 'Ajouter une unité de mesure.'}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="catalog-modal-close"
                        aria-label="Fermer"
                        disabled={busy}
                        onClick={handleClose}
                    >
                        <X size={22} />
                    </button>
                </div>

                <div className="catalog-modal-body">
                    {submitError && (
                        <div
                            className="catalog-form-alert"
                            role="alert"
                        >
                            <AlertCircle size={19} />
                            <span>{submitError}</span>
                        </div>
                    )}

                    <div className="catalog-form-field">
                        <label htmlFor="unit-form-name">
                            Nom de l’unité *
                        </label>

                        <input
                            id="unit-form-name"
                            type="text"
                            value={form.name}
                            placeholder="Ex. Kilogramme"
                            maxLength={100}
                            autoComplete="off"
                            autoFocus
                            required
                            disabled={busy}
                            aria-invalid={Boolean(errors.name)}
                            aria-describedby={
                                errors.name
                                    ? 'unit-name-error'
                                    : undefined
                            }
                            onChange={event => {
                                updateField(
                                    'name',
                                    event.target.value
                                );
                            }}
                        />

                        {errors.name && (
                            <small
                                id="unit-name-error"
                                className="catalog-field-error"
                            >
                                {fieldError('name')}
                            </small>
                        )}
                    </div>

                    <div className="catalog-form-field">
                        <label htmlFor="unit-form-symbol">
                            Symbole *
                        </label>

                        <input
                            id="unit-form-symbol"
                            type="text"
                            value={form.symbol}
                            placeholder="Ex. kg"
                            maxLength={20}
                            autoComplete="off"
                            required
                            disabled={busy}
                            aria-invalid={Boolean(errors.symbol)}
                            aria-describedby={
                                errors.symbol
                                    ? 'unit-symbol-help unit-symbol-error'
                                    : 'unit-symbol-help'
                            }
                            onChange={event => {
                                updateField(
                                    'symbol',
                                    event.target.value
                                );
                            }}
                        />

                        <small
                            id="unit-symbol-help"
                            className="catalog-field-help"
                        >
                            Exemples : kg, m, m², L, pcs.
                        </small>

                        {errors.symbol && (
                            <small
                                id="unit-symbol-error"
                                className="catalog-field-error"
                            >
                                {fieldError('symbol')}
                            </small>
                        )}
                    </div>

                    {!isEdit && (
                        <div className="catalog-form-field">
                            <label className="catalog-checkbox-field">
                                <input
                                    type="checkbox"
                                    checked={form.is_active}
                                    disabled={busy}
                                    onChange={event => {
                                        updateField(
                                            'is_active',
                                            event.target.checked
                                        );
                                    }}
                                />

                                <span>Unité active</span>
                            </label>

                            {errors.is_active && (
                                <small className="catalog-field-error">
                                    {fieldError('is_active')}
                                </small>
                            )}
                        </div>
                    )}
                </div>

                <div className="catalog-modal-footer">
                    <button
                        type="button"
                        className="catalog-secondary-button"
                        disabled={busy}
                        onClick={handleClose}
                    >
                        Annuler
                    </button>

                    <button
                        type="submit"
                        className="catalog-primary-button"
                        disabled={busy || !canManage || !onSubmit}
                    >
                        {busy ? (
                            <LoaderCircle
                                size={18}
                                className="catalog-spin"
                            />
                        ) : (
                            <Save size={18} />
                        )}

                        {busy
                            ? 'Enregistrement...'
                            : 'Enregistrer'}
                    </button>
                </div>
            </form>
        </dialog>
    );
}
