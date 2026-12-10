import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { createColor, updateColor } from '@/api/colors';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { getErrorMessage } from '@/lib/errors';
import type { Color } from '@/types';

interface ColorFormModalProps {
  open: boolean;
  color: Color | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ColorFormModal({ open, color, onClose, onSaved }: ColorFormModalProps) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isEdit = color !== null;

  useEffect(() => {
    if (!open) return;
    setName(color?.name ?? '');
    setError('');
    setBusy(false);
  }, [open, color]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = name.trim();

    if (!value) {
      setError('Color name is required.');
      return;
    }
    if (value.length > 100) {
      setError('Color name must be 100 characters or fewer.');
      return;
    }

    setBusy(true);
    try {
      if (color) await updateColor(color.id, { name: value });
      else await createColor({ name: value });
      toast.success(color ? 'Color updated successfully.' : 'Color created successfully.');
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
      title={isEdit ? 'Edit color' : 'New color'}
      description={isEdit ? `Update color #${color?.id}.` : 'Colors are assigned to products in the catalog.'}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="color-form" loading={busy}>
            {isEdit ? 'Save changes' : 'Create color'}
          </Button>
        </>
      }
    >
      <form id="color-form" className="form" onSubmit={handleSubmit} noValidate>
        <Field
          label="Color name"
          htmlFor="color-name"
          required
          error={error}
          hint="Use a readable name such as Space Grey or Midnight Black."
        >
          <Input
            id="color-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. Midnight Black"
            invalid={Boolean(error)}
            maxLength={100}
            autoFocus
          />
        </Field>
      </form>
    </Modal>
  );
}
