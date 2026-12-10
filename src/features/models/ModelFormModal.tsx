import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { createModel } from '@/api/models';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { getErrorMessage } from '@/lib/errors';
import type { Brand } from '@/types';

interface ModelFormModalProps {
  open: boolean;
  brands: Brand[];
  defaultBrandId: number | null;
  onClose: () => void;
  /** Receives the brand id the new model was created for. */
  onSaved: (brandId: number) => void;
}

export function ModelFormModal({
  open,
  brands,
  defaultBrandId,
  onClose,
  onSaved,
}: ModelFormModalProps) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [brandId, setBrandId] = useState('');
  const [errors, setErrors] = useState<{ name?: string; brandId?: string }>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName('');
    setBrandId(defaultBrandId !== null ? String(defaultBrandId) : '');
    setErrors({});
    setBusy(false);
  }, [open, defaultBrandId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: { name?: string; brandId?: string } = {};
    const value = name.trim();

    if (!value) nextErrors.name = 'Model name is required.';
    else if (value.length > 100) nextErrors.name = 'Model name must be 100 characters or fewer.';

    const parsedBrandId = Number(brandId);
    if (!brandId || !Number.isInteger(parsedBrandId) || parsedBrandId <= 0) {
      nextErrors.brandId = 'Choose a brand for this model.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      await createModel({ name: value, brandId: parsedBrandId });
      toast.success('Model created successfully.');
      onSaved(parsedBrandId);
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
      title="New model"
      description="Models belong to a brand and are referenced by products."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="model-form" loading={busy} disabled={brands.length === 0}>
            Create model
          </Button>
        </>
      }
    >
      <form id="model-form" className="form" onSubmit={handleSubmit} noValidate>
        <Field label="Brand" htmlFor="model-brand" required error={errors.brandId}>
          <Select
            id="model-brand"
            value={brandId}
            onChange={(event) => {
              setBrandId(event.target.value);
              if (errors.brandId) setErrors((current) => ({ ...current, brandId: undefined }));
            }}
            invalid={Boolean(errors.brandId)}
            autoFocus
          >
            <option value="">Select a brand…</option>
            {brands.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Model name"
          htmlFor="model-name"
          required
          error={errors.name}
          hint="For example: ROG Strix G16, MacBook Air M3."
        >
          <Input
            id="model-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (errors.name) setErrors((current) => ({ ...current, name: undefined }));
            }}
            placeholder="e.g. ROG Strix G16"
            invalid={Boolean(errors.name)}
            maxLength={100}
          />
        </Field>
      </form>
    </Modal>
  );
}
