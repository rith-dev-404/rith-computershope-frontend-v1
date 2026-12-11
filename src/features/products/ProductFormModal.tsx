import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { listColors } from '@/api/colors';
import { uploadImage } from '@/api/images';
import { listModels } from '@/api/models';
import { createProduct, updateProduct } from '@/api/products';
import { ImageIcon } from '@/components/Icons';
import { ProductThumb } from '@/components/ProductThumb';
import { Button } from '@/components/ui/Button';
import { Field, FormGrid, Input, Select } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { getErrorMessage } from '@/lib/errors';
import type { Color, Product, ProductPayload } from '@/types';

interface ModelOption {
  id: number;
  name: string;
  brandName?: string;
}

interface ProductFormModalProps {
  open: boolean;
  /** null means "create a new product". */
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}

type FormErrors = Partial<Record<'name' | 'availableUnit' | 'saleUnitPrice' | 'modelId', string>>;

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = 'image/png,image/jpeg,image/webp,image/gif';

export function ProductFormModal({ open, product, onClose, onSaved }: ProductFormModalProps) {
  const toast = useToast();
  const isEdit = product !== null;

  // Reference data used by the selects.
  const [colors, setColors] = useState<Color[]>([]);
  const [catalog, setCatalog] = useState<ModelOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState<string | null>(null);

  // Form state (numbers are kept as strings so inputs behave nicely).
  const [name, setName] = useState('');
  const [availableUnit, setAvailableUnit] = useState('0');
  const [saleUnitPrice, setSaleUnitPrice] = useState('');
  const [imagePath, setImagePath] = useState('');
  const [colorId, setColorId] = useState('');
  const [modelId, setModelId] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [manualModel, setManualModel] = useState(false);
  const [manualModelId, setManualModelId] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName(product?.name ?? '');
    setAvailableUnit(String(product?.availableUnit ?? 0));
    setSaleUnitPrice(product?.saleUnitPrice != null ? String(product.saleUnitPrice) : '');
    setImagePath(product?.imagePath ?? '');
    setColorId(product?.color?.id ? String(product.color.id) : '');
    setModelId(product?.model?.id ? String(product.model.id) : '');
    setBrandFilter('');
    setManualModel(false);
    setManualModelId('');
    setErrors({});
    setBusy(false);
    setUploadBusy(false);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [open, product]);

  // Load colors + every model (with its id) from the catalog.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    setOptionsLoading(true);
    setOptionsError(null);

    Promise.all([listColors({ page: 1, limit: 200 }), listModels()])
      .then(([colorPage, modelList]) => {
        if (cancelled) return;
        setColors(colorPage.list);

        const models = new Map<number, ModelOption>();
        for (const item of modelList) {
          if (item.id != null) {
            models.set(item.id, {
              id: item.id,
              name: item.name,
              brandName: item.brandName ?? undefined,
            });
          }
        }
        setCatalog([...models.values()].sort((a, b) => a.name.localeCompare(b.name)));
      })
      .catch((cause: unknown) => {
        if (!cancelled) setOptionsError(getErrorMessage(cause));
      })
      .finally(() => {
        if (!cancelled) setOptionsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  const colorOptions = useMemo(() => {
    const map = new Map<number, Color>();
    for (const color of colors) map.set(color.id, color);
    if (product?.color) map.set(product.color.id, product.color);
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [colors, product]);

  const modelOptions = useMemo(() => {
    const map = new Map<number, ModelOption>();
    for (const model of catalog) map.set(model.id, model);
    if (product?.model?.id) {
      map.set(product.model.id, {
        id: product.model.id,
        name: product.model.name,
        brandName: product.model.brand?.name,
      });
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [catalog, product]);

  const brandOptions = useMemo(() => {
    const names = new Set<string>();
    for (const model of modelOptions) {
      if (model.brandName) names.add(model.brandName);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [modelOptions]);

  const visibleModels = useMemo(() => {
    if (!brandFilter) return modelOptions;
    const filtered = modelOptions.filter((model) => model.brandName === brandFilter);
    // Keep the selected model visible even when the brand filter hides it.
    const selected = modelOptions.find((model) => String(model.id) === modelId);
    if (selected && !filtered.includes(selected)) return [selected, ...filtered];
    return filtered;
  }, [modelOptions, brandFilter, modelId]);

  function clearError(key: keyof FormErrors) {
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function handleImageFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError(null);

    if (!file.type.startsWith('image/')) {
      setUploadError('Choose an image file (PNG, JPG, WEBP or GIF).');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setUploadError('Image must be 5 MB or smaller.');
      return;
    }

    setUploadBusy(true);
    try {
      const uploaded = await uploadImage(file);
      setImagePath(uploaded.path);
      toast.success('Image uploaded. Save the product to keep it.');
    } catch (cause) {
      setUploadError(getErrorMessage(cause));
    } finally {
      setUploadBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    const trimmedName = name.trim();
    const stock = Number(availableUnit);
    const price = Number(saleUnitPrice);
    const resolvedModelId = manualModel
      ? manualModelId.trim()
        ? Number(manualModelId)
        : null
      : modelId
        ? Number(modelId)
        : null;

    if (!trimmedName) nextErrors.name = 'Product name is required.';
    else if (trimmedName.length > 150) nextErrors.name = 'Product name must be 150 characters or fewer.';

    if (availableUnit.trim() === '' || !Number.isInteger(stock) || stock < 0) {
      nextErrors.availableUnit = 'Enter a whole number of 0 or more.';
    }

    if (saleUnitPrice.trim() === '' || !Number.isFinite(price) || price < 0) {
      nextErrors.saleUnitPrice = 'Enter a price of 0 or more.';
    }

    if (manualModel && manualModelId.trim() && (!Number.isInteger(resolvedModelId) || (resolvedModelId ?? 0) <= 0)) {
      nextErrors.modelId = 'Model ID must be a positive whole number.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: ProductPayload = {
      name: trimmedName,
      availableUnit: stock,
      saleUnitPrice: price,
      imagePath: imagePath.trim() || null,
      colorId: colorId ? Number(colorId) : null,
      modelId: resolvedModelId && Number.isInteger(resolvedModelId) ? resolvedModelId : null,
    };

    setBusy(true);
    try {
      if (product) await updateProduct(product.id, payload);
      else await createProduct(payload);

      toast.success(product ? 'Product updated successfully.' : 'Product created successfully.');
      onSaved();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={busy ? () => undefined : onClose}
      title={isEdit ? 'Edit product' : 'New product'}
      description={
        isEdit
          ? `Update product #${product?.id}.`
          : 'Create a product and link it to an existing color and model.'
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="product-form" loading={busy}>
            {isEdit ? 'Save changes' : 'Create product'}
          </Button>
        </>
      }
    >
      {optionsError && (
        <p className="form-warning">
          Could not load colors/models: {optionsError} You can still save the product with no color or model.
        </p>
      )}

      <form id="product-form" className="form" onSubmit={handleSubmit} noValidate>
        <Field label="Product name" htmlFor="product-name" required error={errors.name}>
          <Input
            id="product-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              clearError('name');
            }}
            placeholder="e.g. ASUS TUF Gaming F15"
            invalid={Boolean(errors.name)}
            maxLength={150}
            autoFocus
          />
        </Field>

        <FormGrid>
          <Field
            label="Available units"
            htmlFor="product-stock"
            required
            error={errors.availableUnit}
            hint="Current quantity on hand."
          >
            <Input
              id="product-stock"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={availableUnit}
              onChange={(event) => {
                setAvailableUnit(event.target.value);
                clearError('availableUnit');
              }}
              invalid={Boolean(errors.availableUnit)}
            />
          </Field>

          <Field
            label="Sale unit price (USD)"
            htmlFor="product-price"
            required
            error={errors.saleUnitPrice}
            hint="Price charged to the customer."
          >
            <Input
              id="product-price"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              value={saleUnitPrice}
              onChange={(event) => {
                setSaleUnitPrice(event.target.value);
                clearError('saleUnitPrice');
              }}
              placeholder="0.00"
              invalid={Boolean(errors.saleUnitPrice)}
            />
          </Field>
        </FormGrid>

        <FormGrid>
          <Field label="Color" htmlFor="product-color" hint="Optional.">
            <Select
              id="product-color"
              value={colorId}
              onChange={(event) => setColorId(event.target.value)}
              disabled={optionsLoading && colorOptions.length === 0}
            >
              <option value="">No color</option>
              {colorOptions.map((color) => (
                <option key={color.id} value={color.id}>
                  {color.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Filter models by brand" htmlFor="product-brand-filter" hint="Only affects the model list below.">
            <Select
              id="product-brand-filter"
              value={brandFilter}
              onChange={(event) => setBrandFilter(event.target.value)}
              disabled={brandOptions.length === 0}
            >
              <option value="">All brands</option>
              {brandOptions.map((brand) => (
                <option key={brand} value={brand}>
                  {brand}
                </option>
              ))}
            </Select>
          </Field>
        </FormGrid>

        <div className="field-group">
          <Field
            label="Model"
            htmlFor="product-model"
            error={errors.modelId}
            hint="All models in the catalog, with their IDs."
          >
            <Select
              id="product-model"
              value={manualModel ? '__manual__' : modelId}
              onChange={(event) => {
                if (event.target.value === '__manual__') {
                  setManualModel(true);
                  setManualModelId(modelId);
                } else {
                  setManualModel(false);
                  setModelId(event.target.value);
                }
                clearError('modelId');
              }}
              disabled={optionsLoading && modelOptions.length === 0}
            >
              <option value="">No model</option>
              {visibleModels.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                  {model.brandName ? ` · ${model.brandName}` : ''}
                </option>
              ))}
              <option value="__manual__">Enter model ID manually…</option>
            </Select>
          </Field>

          <label className="switch-row">
            <input
              type="checkbox"
              checked={manualModel}
              onChange={(event) => {
                setManualModel(event.target.checked);
                if (event.target.checked) setManualModelId(modelId);
                clearError('modelId');
              }}
            />
            <span>
              Use a numeric model ID
              <small>
                Use this only when the model is not in the list above.
              </small>
            </span>
          </label>

          {manualModel && (
            <Field
              label="Model ID"
              htmlFor="product-model-id"
              error={errors.modelId}
              hint="You can read existing IDs from a product row or the API response."
            >
              <Input
                id="product-model-id"
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                value={manualModelId}
                onChange={(event) => {
                  setManualModelId(event.target.value);
                  clearError('modelId');
                }}
                placeholder="e.g. 12"
                invalid={Boolean(errors.modelId)}
              />
            </Field>
          )}
        </div>

        <div className="image-field">
          <div className="image-field__preview">
            {optionsLoading && !imagePath ? (
              <span className="thumb thumb--lg">
                <Spinner size={20} />
              </span>
            ) : (
              <ProductThumb src={imagePath} alt="Product preview" size="lg" />
            )}
            <span className="image-field__caption">Preview</span>
          </div>
          <Field
            label="Image URL or path"
            htmlFor="product-image"
            hint="Upload a file below, paste an image URL, or use a path served by the backend."
            className="image-field__control"
          >
            <Input
              id="product-image"
              value={imagePath}
              onChange={(event) => setImagePath(event.target.value)}
              placeholder="/images/42"
            />
            <div className="image-upload">
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_IMAGE_TYPES}
                hidden
                onChange={handleImageFile}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={<ImageIcon size={15} />}
                loading={uploadBusy}
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
              >
                Upload image
              </Button>
              <span className="image-upload__hint">PNG, JPG, WEBP or GIF · max 5 MB</span>
            </div>
            {uploadError && <p className="form-warning">{uploadError}</p>}
          </Field>
        </div>
      </form>
    </Modal>
  );
}
