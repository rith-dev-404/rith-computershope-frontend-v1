import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { createSale, updateSale } from '@/api/sales';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { getErrorMessage } from '@/lib/errors';
import { nowDateTimeInput, toDateTimeInput } from '@/lib/format';
import type { Sale, SalePayload } from '@/types';

interface SaleFormModalProps {
  open: boolean;
  /** null means "create a new sale". */
  sale: Sale | null;
  onClose: () => void;
  onSaved: () => void;
}

export function SaleFormModal({ open, sale, onClose, onSaved }: SaleFormModalProps) {
  const toast = useToast();
  const isEdit = sale !== null;
  const [soldDate, setSoldDate] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSoldDate(sale?.soldDate ? toDateTimeInput(sale.soldDate) : nowDateTimeInput());
    setError('');
    setBusy(false);
  }, [open, sale]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!soldDate) {
      setError('Choose the date and time of the sale.');
      return;
    }

    const payload: SalePayload = {
      soldDate: soldDate.length === 16 ? `${soldDate}:00` : soldDate,
    };

    setBusy(true);
    try {
      if (sale) await updateSale(sale.id, payload);
      else await createSale(payload);
      toast.success(sale ? 'Sale updated successfully.' : 'Sale created successfully.');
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
      title={isEdit ? 'Edit sale' : 'New sale'}
      description={
        isEdit
          ? `Update sale #${sale?.id}.`
          : 'Create a sale record, then add the products sold in Sale details.'
      }
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="sale-form" loading={busy}>
            {isEdit ? 'Save changes' : 'Create sale'}
          </Button>
        </>
      }
    >
      <form id="sale-form" className="form" onSubmit={handleSubmit} noValidate>
        <Field
          label="Sold date & time"
          htmlFor="sale-date"
          required
          error={error}
          hint="When the sale took place."
        >
          <Input
            id="sale-date"
            type="datetime-local"
            value={soldDate}
            onChange={(event) => {
              setSoldDate(event.target.value);
              if (error) setError('');
            }}
            invalid={Boolean(error)}
            autoFocus
          />
        </Field>
      </form>
    </Modal>
  );
}
