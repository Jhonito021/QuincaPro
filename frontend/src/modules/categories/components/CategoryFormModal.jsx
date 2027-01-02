
import {
    useState,
    useEffect,
    useRef
} from 'react';

import {
    Layers,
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
    validateCreateCategory,
    validateUpdateCategory,
    getInitialCategoryForm,
    getEditCategoryForm
} from '../categories.validator.js';

export default function CategoryFormModal({
    open = false,
    mode = 'create',
    category = null,
    saving = false,
    onClose,
    onSubmit
}) {
    const { can } = usePermissions();

    const canManage = can(
        PERMISSIONS.CATEGORIES_MANAGE
    );

    const isEdit = mode === 'edit';

    const visible =
        open &&
        canManage &&
        (!isEdit || Boolean(category?.id));

    const dialogRef = useRef(null);
    const submittingRef = useRef(false);

    const [form, setForm] = useState(
        getInitialCategoryForm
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
                ? getEditCategoryForm(category)
                : getInitialCategoryForm()
        );

        setErrors({});
        setSubmitError(null);
    }, [visible, isEdit, category]);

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
            ? validateUpdateCategory(form)
            : validateCreateCategory(form);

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
                'Impossible d’enregistrer la catégorie.'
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
            aria-labelledby="category-form-title"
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
                            <Layers size={24} />
                        </div>

                        <div>
                            <h2 id="category-form-title">
                                {isEdit
                                    ? 'Modifier la catégorie'
                                    : 'Nouvelle catégorie'}
                            </h2>

                            <p>
                                {isEdit
                                    ? 'Modifier les informations de la catégorie.'
                                    : 'Ajouter une catégorie de produits.'}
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
                        <label htmlFor="category-form-name">
                            Nom de la catégorie *
                        </label>

                        <input
                            id="category-form-name"
                            type="text"
                            value={form.name}
                            placeholder="Ex. Outillage"
                            maxLength={100}
                            autoComplete="off"
                            autoFocus
                            required
                            disabled={busy}
                            aria-invalid={Boolean(errors.name)}
                            aria-describedby={
                                errors.name
                                    ? 'category-name-error'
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
                                id="category-name-error"
                                className="catalog-field-error"
                            >
                                {fieldError('name')}
                            </small>
                        )}
                    </div>

                    <div className="catalog-form-field">
                        <label htmlFor="category-form-description">
                            Description (facultative)
                        </label>

                        <textarea
                            id="category-form-description"
                            value={form.description}
                            placeholder="Description de la catégorie..."
                            maxLength={500}
                            rows={4}
                            disabled={busy}
                            aria-invalid={Boolean(errors.description)}
                            aria-describedby={
                                errors.description
                                    ? 'category-description-error'
                                    : undefined
                            }
                            onChange={event => {
                                updateField(
                                    'description',
                                    event.target.value
                                );
                            }}
                        />

                        <span className="catalog-character-count">
                            {Array.from(form.description).length}/500
                        </span>

                        {errors.description && (
                            <small
                                id="category-description-error"
                                className="catalog-field-error"
                            >
                                {fieldError('description')}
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

                                <span>Catégorie active</span>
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
