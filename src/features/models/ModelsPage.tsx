import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listBrands } from '@/api/brands';
import { listModelsByBrand } from '@/api/models';
import { usePermissions } from '@/auth/permissions';
import { LayersIcon, PlusIcon, RefreshIcon } from '@/components/Icons';
import { PageHeader } from '@/components/PageHeader';
import { Alert, Badge, EmptyState } from '@/components/ui/Feedback';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Form';
import { TableStatus } from '@/components/ui/TableStatus';
import { usePagedList } from '@/hooks/usePagedList';
import { getErrorMessage } from '@/lib/errors';
import { formatNumber } from '@/lib/format';
import type { Brand, ModelSummary } from '@/types';
import { ModelFormModal } from './ModelFormModal';

export function ModelsPage() {
  const { canWriteCatalog } = usePermissions();
  const brandsQuery = usePagedList<Brand>((params) => listBrands(params), { limit: 100 });
  const brands = brandsQuery.items;

  const [brandId, setBrandId] = useState('');
  const [models, setModels] = useState<ModelSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);

  // Pick the first brand once the brand list arrives.
  useEffect(() => {
    if (!brandId && brands.length > 0) setBrandId(String(brands[0].id));
  }, [brands, brandId]);

  // Load models for the selected brand.
  useEffect(() => {
    if (!brandId) {
      setModels([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setModels([]);

    listModelsByBrand(Number(brandId))
      .then((result) => {
        if (!cancelled) setModels(result);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(getErrorMessage(cause));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [brandId, reloadKey]);

  const selectedBrand = brands.find((brand) => brand.id === Number(brandId));

  if (!brandsQuery.loading && !brandsQuery.error && brands.length === 0) {
    return (
      <>
        <PageHeader eyebrow="Catalog" title="Models" subtitle="Models belong to a brand." />
        <section className="card">
          <EmptyState
            icon={<LayersIcon size={26} />}
            title={canWriteCatalog ? 'Add a brand first' : 'No brands available'}
            description={
              canWriteCatalog
                ? 'A model must belong to a brand, so create at least one brand before adding models.'
                : 'The catalog has no brands yet, so there are no models to display.'
            }
            action={
              <Link to="/brands">
                <Button>{canWriteCatalog ? 'Go to brands' : 'View brands'}</Button>
              </Link>
            }
          />
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Catalog"
        title="Models"
        subtitle="Browse the models attached to each brand. The current API supports listing by brand and creating new models."
        actions={
          canWriteCatalog ? (
            <Button
              icon={<PlusIcon size={16} />}
              onClick={() => setFormOpen(true)}
              disabled={brands.length === 0}
            >
              Add model
            </Button>
          ) : undefined
        }
      />

      {canWriteCatalog && (
        <Alert tone="info" title="Limited by the current API">
          There is no endpoint for updating or deleting models yet, so this page is read-only apart
          from creating new models.
        </Alert>
      )}

      {brandsQuery.error && (
        <Alert
          tone="danger"
          title="Could not load brands"
          action={
            <Button size="sm" variant="secondary" onClick={brandsQuery.refresh}>
              Retry
            </Button>
          }
        >
          {brandsQuery.error}
        </Alert>
      )}

      <section className="card">
        <div className="card__toolbar">
          <div className="brand-picker">
            <label className="field__label" htmlFor="models-brand-filter">
              Brand
            </label>
            <Select
              id="models-brand-filter"
              value={brandId}
              onChange={(event) => setBrandId(event.target.value)}
              disabled={brandsQuery.loading || brands.length === 0}
            >
              {brands.length === 0 && <option value="">No brands available</option>}
              {brands.map((brand) => (
                <option key={brand.id} value={brand.id}>
                  {brand.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="card__toolbar-actions">
            {!loading && !error && (
              <Badge tone="indigo">
                {formatNumber(models.length)} {models.length === 1 ? 'model' : 'models'}
              </Badge>
            )}
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshIcon size={15} />}
              onClick={() => setReloadKey((key) => key + 1)}
              disabled={loading || !brandId}
            >
              Refresh
            </Button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th className="table__id">#</th>
                <th>Model</th>
                <th>Brand</th>
                <th>Access</th>
              </tr>
            </thead>
            <tbody>
              {models.map((model, index) => (
                <tr key={model.id ?? `${model.name}-${index}`}>
                  <td>
                    <span className="mono">{model.id ?? index + 1}</span>
                  </td>
                  <td>
                    <div className="cell-primary">{model.name}</div>
                  </td>
                  <td>
                    <span className="muted">{selectedBrand?.name ?? `Brand #${model.brandId ?? '—'}`}</span>
                  </td>
                  <td>
                    <Badge tone="neutral">Read-only</Badge>
                  </td>
                </tr>
              ))}

              {(loading || error || models.length === 0) && (
                <TableStatus
                  colSpan={4}
                  loading={loading}
                  error={error}
                  empty={!loading && !error && models.length === 0}
                  emptyIcon={<LayersIcon size={24} />}
                  emptyTitle={brandId ? 'No models for this brand' : 'Choose a brand'}
                  emptyDescription={
                    brandId
                      ? 'Create the first model for this brand with the Add model button.'
                      : 'Pick a brand above to load its models.'
                  }
                  emptyAction={
                    canWriteCatalog && brandId ? (
                      <Button size="sm" icon={<PlusIcon size={15} />} onClick={() => setFormOpen(true)}>
                        Add model
                      </Button>
                    ) : undefined
                  }
                  onRetry={() => setReloadKey((key) => key + 1)}
                />
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ModelFormModal
        open={formOpen}
        brands={brands}
        defaultBrandId={brandId ? Number(brandId) : null}
        onClose={() => setFormOpen(false)}
        onSaved={(savedBrandId) => {
          setFormOpen(false);
          setBrandId(String(savedBrandId));
          setReloadKey((key) => key + 1);
        }}
      />
    </>
  );
}
