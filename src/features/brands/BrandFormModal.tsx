import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { createBrand, updateBrand } from '@/api/brands';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { getErrorMessage } from '@/lib/errors';
import type { Brand } from '@/types';

interface BrandFormModalProps {
  open: boolean;
  /** null means "create a new brand". */
  brand: Brand | null;
  onClose: () => void;
  onSaved: () => void;
}

export function BrandFormModal({ open, brand, onClose, onSaved }: BrandFormModalProps) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isEdit = brand !== null;

  useEffect(() => {
    if (!open) return;
    setName(brand?.name ?? '');
    setError('');
    setBusy(false);
  }, [open, brand]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = name.trim();

    if (!value) {
      setError('Brand name is required.');
      return;
    }
    if (value.length > 100) {
      setError('Brand name must be 100 characters or fewer.');
      return;
    }

    setBusy(true);
    try {
      if (brand) await updateBrand(brand.id, { name: value });
      else await createBrand({ name: value });

      toast.success(brand ? 'Brand updated successfully.' : 'Brand created successfully.');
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
      title={isEdit ? 'Edit brand' : 'New brand'}
      description={isEdit ? `Update brand #${brand?.id}.` : 'Add a manufacturer to your catalog.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="brand-form" loading={busy}>
            {isEdit ? 'Save changes' : 'Create brand'}
          </Button>
        </>
      }
    >
      <form id="brand-form" className="form" onSubmit={handleSubmit} noValidate>
        <Field
          label="Brand name"
          htmlFor="brand-name"
          required
          error={error}
          hint="For example: ASUS, Dell, Apple, Logitech."
        >
          <Input
            id="brand-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. ASUS"
            invalid={Boolean(error)}
            maxLength={100}
            autoFocus
          />
        </Field>
      </form>
    </Modal>
  );
}
