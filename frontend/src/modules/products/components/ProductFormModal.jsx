
import {
    useState,
    useEffect,
    useRef
} from 'react';

import {
    PackagePlus,
    Pencil,
    X,
    Save,
    LoaderCircle,
    AlertCircle,
    Info
} from 'lucide-react';

import usePermissions
    from '../../../hooks/usePermissions.js';

import {
    PERMISSIONS
} from '../../../constants/permissions.js';

import {
    getInitialProductForm,
    getEditProductForm,
    validateCreateProduct,
    validateUpdateProduct
} from '../products.validator.js';

export default function ProductFormModal({
    open = false,
    mode = 'create',
    product = null,
    categories = [],
    units = [],
    catalogLoading = false,
    catalogError = null,
    saving = false,
    onClose,
    onSubmit
}) {
    const { can } = usePermissions();

    const isEdit = mode === 'edit';

    const allowed = can(
        isEdit
            ? PERMISSIONS.PRODUCTS_UPDATE
            : PERMISSIONS.PRODUCTS_CREATE
    );

    const visible =
        open &&
        allowed &&
        (!isEdit || Boolean(product?.id));

    const dialogRef = useRef(null);
    const submittingRef = useRef(false);

    const [form, setForm] = useState(
        getInitialProductForm
    );

    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState(null);

    const [submitting, setSubmitting] =
        useState(false);

    const busy = saving || submitting;

    const hasStock =
        isEdit &&
        Number(product?.stock_quantity) !== 0;

    useEffect(() => {
        if (visible) {
            setForm(
                isEdit
                    ? getEditProductForm(product)
                    : getInitialProductForm()
            );

            setErrors({});
            setMessage(null);
        }
    }, [visible, isEdit, product]);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) return;

        const previousFocus =
            document.activeElement;

        if (visible && !dialog.open) {
            dialog.showModal();
        }

        if (!visible && dialog.open) {
            dialog.close();
        }

        return () => {
            if (dialog.open) {
                dialog.close();
            }

            if (previousFocus?.isConnected) {
                previousFocus.focus();
            }
        };
    }, [visible]);

    const categoryOptions = categories.filter(
        category =>
            category.is_active === true ||
            (
                isEdit &&
                category.id === product?.category_id
            )
    );

    const unitOptions = units.filter(
        unit =>
            unit.is_active === true ||
            (
                isEdit &&
                unit.id === product?.unit_id
            )
    );

    if (
        isEdit &&
        product?.category_id &&
        !categoryOptions.some(
            item => item.id === product.category_id
        )
    ) {
        categoryOptions.push({
            id: product.category_id,
            name: product.category_name || 'Catégorie actuelle',
            is_active: false
        });
    }

    if (
        isEdit &&
        product?.unit_id &&
        !unitOptions.some(
            item => item.id === product.unit_id
        )
    ) {
        unitOptions.push({
            id: product.unit_id,
            name: product.unit_name || 'Unité actuelle',
            symbol: product.unit_symbol || '',
            is_active: false
        });
    }

    function updateField(field, value) {
        if (busy) return;

        setForm(previous => ({
            ...previous,
            [field]: value
        }));

        setErrors(previous => ({
            ...previous,
            [field]: undefined
        }));

        setMessage(null);
    }

    function closeModal() {
        if (!busy) {
            onClose?.();
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (
            !allowed ||
            busy ||
            submittingRef.current ||
            !onSubmit ||
            catalogLoading ||
            catalogError
        ) {
            return;
        }

        const result = isEdit
            ? validateUpdateProduct(form)
            : validateCreateProduct(form);

        if (!result.valid) {
            setErrors(result.errors);
            setMessage(result.message);
            return;
        }

        const data = { ...result.data };

        if (isEdit) {
            for (const field of Object.keys(data)) {
                if (data[field] === product[field]) {
                    delete data[field];
                }
            }

            if (Object.keys(data).length === 0) {
                setMessage(
                    'Aucune modification détectée.'
                );

                return;
            }
        }

        submittingRef.current = true;

        setSubmitting(true);
        setErrors({});
        setMessage(null);

        try {
            const response = await onSubmit(data);

            if (response?.success) {
                onClose?.();
            } else {
                setErrors(response?.errors || {});

                setMessage(
                    response?.message ||
                    'Impossible d’enregistrer le produit.'
                );
            }
        } catch (error) {
            setMessage(
                error?.userMessage ||
                'Une erreur est survenue.'
            );
        } finally {
            submittingRef.current = false;
            setSubmitting(false);
        }
    }

    function fieldError(field) {
        if (!errors[field]) return null;

        const text = Array.isArray(errors[field])
            ? errors[field].join(' ')
            : errors[field];

        return (
            <span
                className="catalog-field-error"
                role="alert"
            >
                {text}
            </span>
        );
    }

    if (!visible) return null;

    const HeaderIcon = isEdit
        ? Pencil
        : PackagePlus;

    return (
        <dialog
            ref={dialogRef}
            className="catalog-modal product-form-modal"
            aria-labelledby="product-form-title"
            onCancel={event => {
                event.preventDefault();
                closeModal();
            }}
        >
            <form
                className="catalog-modal-form"
                onSubmit={handleSubmit}
                noValidate
            >
                <header className="catalog-modal-header">
                    <div className="catalog-modal-heading">
                        <div className="catalog-modal-icon">
                            <HeaderIcon size={24} />
                        </div>

                        <div>
                            <h2 id="product-form-title">
                                {isEdit
                                    ? 'Modifier le produit'
                                    : 'Nouveau produit'}
                            </h2>

                            <p>
                                Renseignez les informations de l’article.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="catalog-modal-close"
                        aria-label="Fermer"
                        disabled={busy}
                        onClick={closeModal}
                    >
                        <X size={22} />
                    </button>
                </header>

                <div className="catalog-modal-body">
                    {(message || catalogError) && (
                        <div
                            className="catalog-form-alert"
                            role="alert"
                        >
                            <AlertCircle size={20} />

                            <span>
                                {message || catalogError}
                            </span>
                        </div>
                    )}

                    <label className="catalog-form-field">
                        <span>Référence</span>

                        <input
                            type="text"
                            value={
                                isEdit
                                    ? product.reference
                                    : 'Générée automatiquement'
                            }
                            readOnly
                        />
                    </label>

                    <label className="catalog-form-field">
                        <span>Désignation *</span>

                        <input
                            type="text"
                            value={form.name}
                            maxLength={150}
                            placeholder="Ex : Ciment 50 kg"
                            disabled={busy}
                            aria-invalid={Boolean(errors.name)}
                            onChange={event =>
                                updateField(
                                    'name',
                                    event.target.value
                                )
                            }
                        />

                        {fieldError('name')}
                    </label>

                    <div className="product-form-grid">
                        <label className="catalog-form-field">
                            <span>Catégorie *</span>

                            <select
                                value={form.category_id}
                                disabled={busy || catalogLoading}
                                aria-invalid={Boolean(errors.category_id)}
                                onChange={event =>
                                    updateField(
                                        'category_id',
                                        event.target.value
                                    )
                                }
                            >
                                <option value="">
                                    Sélectionner une catégorie
                                </option>

                                {categoryOptions.map(category => (
                                    <option
                                        key={category.id}
                                        value={category.id}
                                        disabled={
                                            category.is_active === false &&
                                            category.id !== product?.category_id
                                        }
                                    >
                                        {category.name}

                                        {category.is_active === false
                                            ? ' (inactive)'
                                            : ''}
                                    </option>
                                ))}
                            </select>

                            {fieldError('category_id')}
                        </label>

                        <label className="catalog-form-field">
                            <span>Unité *</span>

                            <select
                                value={form.unit_id}
                                disabled={
                                    busy ||
                                    catalogLoading ||
                                    hasStock
                                }
                                aria-invalid={Boolean(errors.unit_id)}
                                onChange={event =>
                                    updateField(
                                        'unit_id',
                                        event.target.value
                                    )
                                }
                            >
                                <option value="">
                                    Sélectionner une unité
                                </option>

                                {unitOptions.map(unit => (
                                    <option
                                        key={unit.id}
                                        value={unit.id}
                                        disabled={
                                            unit.is_active === false &&
                                            unit.id !== product?.unit_id
                                        }
                                    >
                                        {unit.name}

                                        {unit.symbol
                                            ? ` (${unit.symbol})`
                                            : ''}

                                        {unit.is_active === false
                                            ? ' - inactive'
                                            : ''}
                                    </option>
                                ))}
                            </select>

                            {fieldError('unit_id')}

                            {hasStock && (
                                <small className="catalog-field-help">
                                    Unité non modifiable tant que le stock est non nul.
                                </small>
                            )}
                        </label>

                        {[
                            {
                                key: 'purchase_price',
                                label: 'Prix d’achat (Ar)',
                                placeholder: '0.00'
                            },
                            {
                                key: 'selling_price',
                                label: 'Prix de vente (Ar) *',
                                placeholder: '0.00'
                            }
                        ].map(field => (
                            <label
                                key={field.key}
                                className="catalog-form-field"
                            >
                                <span>{field.label}</span>

                                <input
                                    type="text"
                                    inputMode="decimal"
                                    value={form[field.key]}
                                    maxLength={32}
                                    placeholder={field.placeholder}
                                    disabled={busy}
                                    aria-invalid={Boolean(errors[field.key])}
                                    onChange={event =>
                                        updateField(
                                            field.key,
                                            event.target.value.replace(',', '.')
                                        )
                                    }
                                />

                                {fieldError(field.key)}
                            </label>
                        ))}

                        <label className="catalog-form-field">
                            <span>
                                {isEdit
                                    ? 'Stock actuel'
                                    : 'Stock initial'}
                            </span>

                            <input
                                type="text"
                                value={
                                    isEdit
                                        ? product.stock_quantity
                                        : '0.000'
                                }
                                readOnly
                            />
                        </label>

                        <label className="catalog-form-field">
                            <span>Seuil d’alerte</span>

                            <input
                                type="text"
                                inputMode="decimal"
                                value={form.alert_threshold}
                                maxLength={32}
                                placeholder="0.000"
                                disabled={busy}
                                aria-invalid={Boolean(errors.alert_threshold)}
                                onChange={event =>
                                    updateField(
                                        'alert_threshold',
                                        event.target.value.replace(',', '.')
                                    )
                                }
                            />

                            {fieldError('alert_threshold')}
                        </label>
                    </div>

                    {!isEdit && (
                        <label className="catalog-checkbox-field">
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

                            <span>Produit actif</span>
                        </label>
                    )}

                    <div className="product-form-info">
                        <Info size={18} />

                        <span>
                            Le stock est géré par les approvisionnements
                            et les mouvements de stock.
                        </span>
                    </div>
                </div>

                <footer className="catalog-modal-footer">
                    <button
                        type="button"
                        className="catalog-secondary-button"
                        disabled={busy}
                        onClick={closeModal}
                    >
                        Annuler
                    </button>

                    <button
                        type="submit"
                        className="catalog-primary-button"
                        disabled={
                            busy ||
                            catalogLoading ||
                            Boolean(catalogError)
                        }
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
                </footer>
            </form>
        </dialog>
    );
}
