import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { listProducts } from '@/api/products';
import { listSales } from '@/api/sales';
import { createSaleDetail, updateSaleDetail } from '@/api/saleDetails';
import { Button } from '@/components/ui/Button';
import { Field, FormGrid, Input, Select } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency, toNumber } from '@/lib/format';
import type { Product, Sale, SaleDetail, SaleDetailPayload } from '@/types';

interface SaleDetailFormModalProps {
  open: boolean;
  /** null means "create a new sale detail". */
  saleDetail: SaleDetail | null;
  /** Pre-select a sale when creating a line from the Sales page. */
  defaultSaleId?: number | null;
  /** Pre-select a product when creating a line from a product filter. */
  defaultProductId?: number | null;
  onClose: () => void;
  onSaved: () => void;
}

type FormErrors = Partial<Record<'saleId' | 'productId' | 'amount' | 'unit', string>>;

export function SaleDetailFormModal({
  open,
  saleDetail,
  defaultSaleId = null,
  defaultProductId = null,
  onClose,
  onSaved,
}: SaleDetailFormModalProps) {
  const toast = useToast();
  const isEdit = saleDetail !== null;

  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState<string | null>(null);

  const [saleId, setSaleId] = useState('');
  const [productId, setProductId] = useState('');
  const [unit, setUnit] = useState('1');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const initialSaleId = saleDetail?.sale?.id ?? saleDetail?.saleId ?? defaultSaleId;
    const initialProductId = saleDetail?.product?.id ?? saleDetail?.productId ?? defaultProductId;
    setSaleId(initialSaleId != null ? String(initialSaleId) : '');
    setProductId(initialProductId != null ? String(initialProductId) : '');
    setUnit(String(saleDetail?.unit ?? 1));
    setAmount(saleDetail?.amount != null ? String(saleDetail.amount) : '');
    setErrors({});
    setBusy(false);
  }, [open, saleDetail, defaultSaleId, defaultProductId]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setOptionsLoading(true);
    setOptionsError(null);

    Promise.all([listSales({ page: 1, limit: 200 }), listProducts({ page: 1, limit: 200 })])
      .then(([salesPage, productsPage]) => {
        if (!cancelled) {
          setSales(salesPage.list);
          setProducts(productsPage.list);
        }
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

  const saleOptions = useMemo(() => {
    const map = new Map<number, Sale>();
    for (const item of sales) map.set(item.id, item);
    if (saleDetail?.sale) map.set(saleDetail.sale.id, saleDetail.sale);
    else if (saleDetail?.saleId != null && !map.has(saleDetail.saleId)) {
      map.set(saleDetail.saleId, { id: saleDetail.saleId, soldDate: null });
    }
    return [...map.values()];
  }, [sales, saleDetail]);

  const productOptions = useMemo(() => {
    const map = new Map<number, Product>();
    for (const item of products) map.set(item.id, item);
    if (saleDetail?.product) map.set(saleDetail.product.id, saleDetail.product);
    else if (saleDetail?.productId != null && !map.has(saleDetail.productId)) {
      map.set(saleDetail.productId, {
        id: saleDetail.productId,
        name: `Product #${saleDetail.productId}`,
        availableUnit: null,
        imagePath: null,
        saleUnitPrice: null,
      });
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [products, saleDetail]);

  const selectedProduct = productOptions.find((item) => String(item.id) === productId);
  const unitPrice = selectedProduct ? toNumber(selectedProduct.saleUnitPrice) : 0;
  const suggestedAmount = Number(unit) * unitPrice;

  function clearError(key: keyof FormErrors) {
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  }

  /** Pre-fill the line total from the product's sale price while creating a new line. */
  function applySuggestedAmount(nextProductId: string, nextUnit: string) {
    if (isEdit) return;
    const product = productOptions.find((item) => String(item.id) === nextProductId);
    const price = product ? toNumber(product.saleUnitPrice) : 0;
    const computed = Number(nextUnit) * price;
    if (price > 0 && Number.isFinite(computed) && computed > 0) {
      setAmount(computed.toFixed(2));
      clearError('amount');
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    const parsedSaleId = Number(saleId);
    const parsedProductId = Number(productId);
    const parsedUnit = Number(unit);
    const parsedAmount = Number(amount);

    if (!saleId || !Number.isInteger(parsedSaleId) || parsedSaleId <= 0) {
      nextErrors.saleId = 'Choose the sale this line belongs to.';
    }
    if (!productId || !Number.isInteger(parsedProductId) || parsedProductId <= 0) {
      nextErrors.productId = 'Choose the product sold.';
    }
    if (unit.trim() === '' || !Number.isInteger(parsedUnit) || parsedUnit <= 0) {
      nextErrors.unit = 'Enter a whole number of units greater than 0.';
    }
    if (amount.trim() === '' || !Number.isFinite(parsedAmount) || parsedAmount < 0) {
      nextErrors.amount = 'Enter an amount of 0 or more.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: SaleDetailPayload = {
      saleId: parsedSaleId,
      productId: parsedProductId,
      unit: parsedUnit,
      amount: parsedAmount,
    };

    setBusy(true);
    try {
      if (saleDetail) await updateSaleDetail(saleDetail.id, payload);
      else await createSaleDetail(payload);
      toast.success(saleDetail ? 'Sale line updated.' : 'Sale line added.');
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
      title={isEdit ? 'Edit sale line' : 'Add sale line'}
      description={
        isEdit
          ? `Update sale detail #${saleDetail?.id}.`
          : 'Link a product to a sale with the quantity and line amount.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="sale-detail-form" loading={busy}>
            {isEdit ? 'Save changes' : 'Add line'}
          </Button>
        </>
      }
    >
      {optionsError && <p className="form-warning">Could not load options: {optionsError}</p>}

      <form id="sale-detail-form" className="form" onSubmit={handleSubmit} noValidate>
        <Field label="Sale" htmlFor="detail-sale" required error={errors.saleId}>
          <Select
            id="detail-sale"
            value={saleId}
            onChange={(event) => {
              setSaleId(event.target.value);
              clearError('saleId');
            }}
            invalid={Boolean(errors.saleId)}
            disabled={optionsLoading && saleOptions.length === 0}
          >
            <option value="">{optionsLoading ? 'Loading sales…' : 'Select a sale…'}</option>
            {saleOptions.map((item) => (
              <option key={item.id} value={item.id}>
                Sale #{item.id} — {item.soldDate ? item.soldDate.slice(0, 16).replace('T', ' ') : ''}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Product" htmlFor="detail-product" required error={errors.productId}>
          <Select
            id="detail-product"
            value={productId}
            onChange={(event) => {
              setProductId(event.target.value);
              clearError('productId');
              applySuggestedAmount(event.target.value, unit);
            }}
            invalid={Boolean(errors.productId)}
            disabled={optionsLoading && productOptions.length === 0}
          >
            <option value="">{optionsLoading ? 'Loading products…' : 'Select a product…'}</option>
            {productOptions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} (#{item.id})
              </option>
            ))}
          </Select>
        </Field>

        <FormGrid>
          <Field
            label="Units sold"
            htmlFor="detail-unit"
            required
            error={errors.unit}
            hint="Quantity of products in this line."
          >
            <Input
              id="detail-unit"
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={unit}
              onChange={(event) => {
                setUnit(event.target.value);
                clearError('unit');
                applySuggestedAmount(productId, event.target.value);
              }}
              invalid={Boolean(errors.unit)}
            />
          </Field>

          <Field
            label="Line amount (USD)"
            htmlFor="detail-amount"
            required
            error={errors.amount}
            hint="Total charged for this line (units × product price)."
          >
            <Input
              id="detail-amount"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value);
                clearError('amount');
              }}
              placeholder="0.00"
              invalid={Boolean(errors.amount)}
            />
          </Field>
        </FormGrid>

        {unitPrice > 0 && Number.isFinite(suggestedAmount) && suggestedAmount > 0 && (
          <p className="form-summary">
            Product price {formatCurrency(unitPrice)} × {Number.isFinite(Number(unit)) ? Number(unit) : 0}{' '}
            units = <strong>{formatCurrency(suggestedAmount)}</strong>
          </p>
        )}
      </form>
    </Modal>
  );
}
