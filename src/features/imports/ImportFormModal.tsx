import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { createProductImport, updateProductImport } from '@/api/imports';
import { listProducts } from '@/api/products';
import { Button } from '@/components/ui/Button';
import { Field, FormGrid, Input, Select } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency, nowDateTimeInput, toDateTimeInput } from '@/lib/format';
import type { Product, ProductImport, ProductImportPayload } from '@/types';

interface ImportFormModalProps {
  open: boolean;
  /** null means "create a new import record". */
  productImport: ProductImport | null;
  onClose: () => void;
  onSaved: () => void;
}

type FormErrors = Partial<Record<'productId' | 'dateImport' | 'importUnit' | 'pricePerUnit', string>>;

export function ImportFormModal({ open, productImport, onClose, onSaved }: ImportFormModalProps) {
  const toast = useToast();
  const isEdit = productImport !== null;

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);

  const [productId, setProductId] = useState('');
  const [dateImport, setDateImport] = useState('');
  const [importUnit, setImportUnit] = useState('1');
  const [pricePerUnit, setPricePerUnit] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const initialProductId = productImport?.product?.id ?? productImport?.productId;
    setProductId(initialProductId != null ? String(initialProductId) : '');
    setDateImport(
      productImport?.dateImport ? toDateTimeInput(productImport.dateImport) : nowDateTimeInput(),
    );
    setImportUnit(String(productImport?.importUnit ?? 1));
    setPricePerUnit(
      productImport?.pricePerUnit != null ? String(productImport.pricePerUnit) : '',
    );
    setErrors({});
    setBusy(false);
  }, [open, productImport]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    setProductsLoading(true);
    setProductsError(null);

    listProducts({ page: 1, limit: 200 })
      .then((page) => {
        if (!cancelled) setProducts(page.list);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setProductsError(getErrorMessage(cause));
      })
      .finally(() => {
        if (!cancelled) setProductsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  const productOptions = useMemo(() => {
    const map = new Map<number, Product>();
    for (const product of products) map.set(product.id, product);
    if (productImport?.product) map.set(productImport.product.id, productImport.product);
    else if (productImport?.productId != null && !map.has(productImport.productId)) {
      map.set(productImport.productId, {
        id: productImport.productId,
        name: `Product #${productImport.productId}`,
        availableUnit: null,
        imagePath: null,
        saleUnitPrice: null,
      });
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [products, productImport]);

  function clearError(key: keyof FormErrors) {
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    const units = Number(importUnit);
    const price = Number(pricePerUnit);
    const parsedProductId = Number(productId);

    if (!productId || !Number.isInteger(parsedProductId) || parsedProductId <= 0) {
      nextErrors.productId = 'Choose the product that was imported.';
    }
    if (!dateImport) {
      nextErrors.dateImport = 'Choose the date and time of the import.';
    }
    if (importUnit.trim() === '' || !Number.isInteger(units) || units <= 0) {
      nextErrors.importUnit = 'Enter a whole number greater than 0.';
    }
    if (pricePerUnit.trim() === '' || !Number.isFinite(price) || price < 0) {
      nextErrors.pricePerUnit = 'Enter a price of 0 or more.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: ProductImportPayload = {
      productId: parsedProductId,
      dateImport: dateImport.length === 16 ? `${dateImport}:00` : dateImport,
      importUnit: units,
      pricePerUnit: price,
    };

    setBusy(true);
    try {
      if (productImport) await updateProductImport(productImport.id, payload);
      else await createProductImport(payload);

      toast.success(productImport ? 'Import record updated.' : 'Import record created.');
      onSaved();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const estimatedTotal = Number(importUnit) * Number(pricePerUnit);

  return (
    <Modal
      open={open}
      onClose={busy ? () => undefined : onClose}
      title={isEdit ? 'Edit import record' : 'New stock import'}
      description={
        isEdit
          ? `Update import record #${productImport?.id}.`
          : 'Record units received from a supplier for a product.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="import-form" loading={busy}>
            {isEdit ? 'Save changes' : 'Create record'}
          </Button>
        </>
      }
    >
      {productsError && (
        <p className="form-warning">
          Could not load products: {productsError} You can still enter the product by choosing from the
          current list.
        </p>
      )}

      <form id="import-form" className="form" onSubmit={handleSubmit} noValidate>
        <Field label="Product" htmlFor="import-product" required error={errors.productId}>
          <Select
            id="import-product"
            value={productId}
            onChange={(event) => {
              setProductId(event.target.value);
              clearError('productId');
            }}
            invalid={Boolean(errors.productId)}
            disabled={productsLoading && productOptions.length === 0}
          >
            <option value="">
              {productsLoading ? 'Loading products…' : 'Select a product…'}
            </option>
            {productOptions.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} (#{product.id})
              </option>
            ))}
          </Select>
        </Field>

        <FormGrid>
          <Field
            label="Import date & time"
            htmlFor="import-date"
            required
            error={errors.dateImport}
            hint="When the stock arrived."
          >
            <Input
              id="import-date"
              type="datetime-local"
              value={dateImport}
              onChange={(event) => {
                setDateImport(event.target.value);
                clearError('dateImport');
              }}
              invalid={Boolean(errors.dateImport)}
            />
          </Field>

          <Field
            label="Units imported"
            htmlFor="import-units"
            required
            error={errors.importUnit}
            hint="Number of units received."
          >
            <Input
              id="import-units"
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={importUnit}
              onChange={(event) => {
                setImportUnit(event.target.value);
                clearError('importUnit');
              }}
              invalid={Boolean(errors.importUnit)}
            />
          </Field>
        </FormGrid>

        <Field
          label="Price per unit (USD)"
          htmlFor="import-price"
          required
          error={errors.pricePerUnit}
          hint="Cost paid to the supplier for each unit."
        >
          <Input
            id="import-price"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            value={pricePerUnit}
            onChange={(event) => {
              setPricePerUnit(event.target.value);
              clearError('pricePerUnit');
            }}
            placeholder="0.00"
            invalid={Boolean(errors.pricePerUnit)}
          />
        </Field>

        {Number.isFinite(estimatedTotal) && estimatedTotal > 0 && (
          <p className="form-summary">
            Total cost: <strong>{formatCurrency(estimatedTotal)}</strong> for{' '}
            {Number.isFinite(Number(importUnit)) ? Number(importUnit) : 0} units
          </p>
        )}
      </form>
    </Modal>
  );
}
