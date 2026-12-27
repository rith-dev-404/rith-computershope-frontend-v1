import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { listSaleDetailsBySale, listSales } from '@/api/sales';
import { createReport, updateReport } from '@/api/reports';
import { Button } from '@/components/ui/Button';
import { Field, FormGrid, Input, Select, Textarea } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency, nowDateTimeInput, toDateTimeInput, toNumber } from '@/lib/format';
import type { Report, ReportPayload, Sale, SaleDetail } from '@/types';

interface ReportFormModalProps {
  open: boolean;
  /** null means "create a new report". */
  report: Report | null;
  onClose: () => void;
  onSaved: () => void;
}

type FormErrors = Partial<
  Record<'saleId' | 'reportDate' | 'totalAmount' | 'totalUnit' | 'note', string>
>;

export function ReportFormModal({ open, report, onClose, onSaved }: ReportFormModalProps) {
  const toast = useToast();
  const isEdit = report !== null;

  const [sales, setSales] = useState<Sale[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState<string | null>(null);

  const [saleId, setSaleId] = useState('');
  const [reportDate, setReportDate] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [totalUnit, setTotalUnit] = useState('0');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const initialSaleId = report?.sale?.id ?? report?.saleId;
    setSaleId(initialSaleId != null ? String(initialSaleId) : '');
    setReportDate(report?.reportDate ? toDateTimeInput(report.reportDate) : nowDateTimeInput());
    setTotalAmount(report?.totalAmount != null ? String(report.totalAmount) : '');
    setTotalUnit(String(report?.totalUnit ?? 0));
    setNote(report?.note ?? '');
    setErrors({});
    setBusy(false);
  }, [open, report]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setOptionsLoading(true);
    setOptionsError(null);

    listSales({ page: 1, limit: 200 })
      .then((page) => {
        if (!cancelled) setSales(page.list);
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
    if (report?.sale) map.set(report.sale.id, report.sale);
    else if (report?.saleId != null && !map.has(report.saleId)) {
      map.set(report.saleId, { id: report.saleId, soldDate: null });
    }
    return [...map.values()];
  }, [sales, report]);

  function clearError(key: keyof FormErrors) {
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  }

  /** Auto-fill totals from the sale's line items when creating a new report. */
  async function handleSaleChange(nextSaleId: string) {
    setSaleId(nextSaleId);
    clearError('saleId');
    if (isEdit) return;
    const parsed = Number(nextSaleId);
    if (!Number.isInteger(parsed) || parsed <= 0) return;
    try {
      const details: SaleDetail[] = await listSaleDetailsBySale(parsed);
      const amount = details.reduce((sum, line) => sum + toNumber(line.amount), 0);
      const units = details.reduce((sum, line) => sum + toNumber(line.unit), 0);
      if (details.length > 0) {
        setTotalAmount(amount.toFixed(2));
        setTotalUnit(String(units));
        clearError('totalAmount');
        clearError('totalUnit');
      }
    } catch (cause) {
      toast.error(`Could not prefill totals from sale #${parsed}: ${getErrorMessage(cause)}`);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    const parsedSaleId = Number(saleId);
    const parsedAmount = Number(totalAmount);
    const parsedUnit = Number(totalUnit);

    if (!saleId || !Number.isInteger(parsedSaleId) || parsedSaleId <= 0) {
      nextErrors.saleId = 'Choose the sale this report summarizes.';
    }
    if (!reportDate) {
      nextErrors.reportDate = 'Choose the date and time of the report.';
    }
    if (totalAmount.trim() === '' || !Number.isFinite(parsedAmount) || parsedAmount < 0) {
      nextErrors.totalAmount = 'Enter a total amount of 0 or more.';
    }
    if (totalUnit.trim() === '' || !Number.isInteger(parsedUnit) || parsedUnit < 0) {
      nextErrors.totalUnit = 'Enter a whole number of units of 0 or more.';
    }
    if (note.trim().length > 255) {
      nextErrors.note = 'Note must be 255 characters or fewer.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: ReportPayload = {
      saleId: parsedSaleId,
      reportDate: reportDate.length === 16 ? `${reportDate}:00` : reportDate,
      totalAmount: parsedAmount,
      totalUnit: parsedUnit,
      note: note.trim() || null,
    };

    setBusy(true);
    try {
      if (report) await updateReport(report.id, payload);
      else await createReport(payload);
      toast.success(report ? 'Report updated.' : 'Report created.');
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
      title={isEdit ? 'Edit report' : 'New report'}
      description={
        isEdit
          ? `Update report #${report?.id}.`
          : 'Summarize a sale. Choosing a sale pre-fills the totals from its lines.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="report-form" loading={busy}>
            {isEdit ? 'Save changes' : 'Create report'}
          </Button>
        </>
      }
    >
      {optionsError && <p className="form-warning">Could not load sales: {optionsError}</p>}

      <form id="report-form" className="form" onSubmit={handleSubmit} noValidate>
        <Field label="Sale" htmlFor="report-sale" required error={errors.saleId}>
          <Select
            id="report-sale"
            value={saleId}
            onChange={(event) => void handleSaleChange(event.target.value)}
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

        <Field
          label="Report date & time"
          htmlFor="report-date"
          required
          error={errors.reportDate}
          hint="When the report was generated."
        >
          <Input
            id="report-date"
            type="datetime-local"
            value={reportDate}
            onChange={(event) => {
              setReportDate(event.target.value);
              clearError('reportDate');
            }}
            invalid={Boolean(errors.reportDate)}
          />
        </Field>

        <FormGrid>
          <Field
            label="Total amount (USD)"
            htmlFor="report-amount"
            required
            error={errors.totalAmount}
            hint="Total revenue of the summarized sale."
          >
            <Input
              id="report-amount"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              value={totalAmount}
              onChange={(event) => {
                setTotalAmount(event.target.value);
                clearError('totalAmount');
              }}
              placeholder="0.00"
              invalid={Boolean(errors.totalAmount)}
            />
          </Field>

          <Field
            label="Total units"
            htmlFor="report-units"
            required
            error={errors.totalUnit}
            hint="Total quantity of products sold."
          >
            <Input
              id="report-units"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={totalUnit}
              onChange={(event) => {
                setTotalUnit(event.target.value);
                clearError('totalUnit');
              }}
              invalid={Boolean(errors.totalUnit)}
            />
          </Field>
        </FormGrid>

        <Field label="Note" htmlFor="report-note" error={errors.note} hint="Optional summary text.">
          <Textarea
            id="report-note"
            rows={2}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              clearError('note');
            }}
            placeholder="e.g. Daily summary of sale #101"
            invalid={Boolean(errors.note)}
          />
        </Field>

        {Number.isFinite(Number(totalAmount)) && Number(totalAmount) > 0 && (
          <p className="form-summary">
            Report total: <strong>{formatCurrency(totalAmount)}</strong> for{' '}
            {Number.isFinite(Number(totalUnit)) ? Number(totalUnit) : 0} units
          </p>
        )}
      </form>
    </Modal>
  );
}
