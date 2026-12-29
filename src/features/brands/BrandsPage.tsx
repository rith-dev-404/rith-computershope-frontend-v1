import { useState } from 'react';
import { deleteBrand, listBrands } from '@/api/brands';
import { listModelsByBrand } from '@/api/models';
import { usePermissions } from '@/auth/permissions';
import {
  LayersIcon,
  PencilIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TagIcon,
  TrashIcon,
} from '@/components/Icons';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Badge, EmptyState } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/Form';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Spinner } from '@/components/ui/Spinner';
import { TableStatus } from '@/components/ui/TableStatus';
import { useToast } from '@/components/ui/Toast';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { usePagedList } from '@/hooks/usePagedList';
import { getErrorMessage } from '@/lib/errors';
import { formatNumber } from '@/lib/format';
import type { Brand, ModelSummary } from '@/types';
import { BrandFormModal } from './BrandFormModal';

export function BrandsPage() {
  const toast = useToast();
  const { canWriteCatalog, canDelete } = usePermissions();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search.trim(), 350);

  const { items, pagination, loading, error, page, limit, setPage, setLimit, refresh } =
    usePagedList<Brand>(
      (params) => listBrands({ ...params, name: debouncedSearch || undefined }),
      { limit: 10, deps: [debouncedSearch] },
    );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);

  const [deleting, setDeleting] = useState<Brand | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [modelsBrand, setModelsBrand] = useState<Brand | null>(null);
  const [models, setModels] = useState<ModelSummary[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState<string | null>(null);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(brand: Brand) {
    setEditing(brand);
    setFormOpen(true);
  }

  async function openModels(brand: Brand) {
    setModelsBrand(brand);
    setModels([]);
    setModelsError(null);
    setModelsLoading(true);
    try {
      setModels(await listModelsByBrand(brand.id));
    } catch (cause) {
      setModelsError(getErrorMessage(cause));
    } finally {
      setModelsLoading(false);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteBrand(deleting.id);
      toast.success(`Brand "${deleting.name}" deleted.`);
      setDeleting(null);
      if (items.length === 1 && page > 1) setPage(page - 1);
      else refresh();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Catalog"
        title="Brands"
        subtitle="Manage the manufacturers behind your products. Search by name or open a brand to inspect its models."
        actions={
          canWriteCatalog ? (
            <Button icon={<PlusIcon size={16} />} onClick={openCreate}>
              Add brand
            </Button>
          ) : undefined
        }
      />

      <section className="card">
        <div className="card__toolbar">
          <div className="search">
            <SearchIcon size={16} className="search__icon" />
            <Input
              className="search__input"
              placeholder="Search brands by name…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              aria-label="Search brands by name"
            />
          </div>
          <div className="card__toolbar-actions">
            {pagination && <Badge tone="neutral">{formatNumber(pagination.totalElements)} brands</Badge>}
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshIcon size={15} />}
              onClick={refresh}
              disabled={loading}
            >
              Refresh
            </Button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th className="table__id">ID</th>
                <th>Name</th>
                <th className="table__right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((brand) => (
                <tr key={brand.id}>
                  <td>
                    <span className="mono">#{brand.id}</span>
                  </td>
                  <td>
                    <div className="cell-primary">{brand.name}</div>
                  </td>
                  <td>
                    <div className="table__actions">
                      <button
                        type="button"
                        className="icon-btn"
                        title="View models"
                        aria-label={`View models for ${brand.name}`}
                        onClick={() => void openModels(brand)}
                      >
                        <LayersIcon size={16} />
                      </button>
                      {canWriteCatalog && (
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit brand"
                          aria-label={`Edit ${brand.name}`}
                          onClick={() => openEdit(brand)}
                        >
                          <PencilIcon size={16} />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          title="Delete brand"
                          aria-label={`Delete ${brand.name}`}
                          onClick={() => setDeleting(brand)}
                        >
                          <TrashIcon size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {(loading || error || items.length === 0) && (
                <TableStatus
                  colSpan={3}
                  loading={loading}
                  error={error}
                  empty={!loading && !error && items.length === 0}
                  emptyIcon={<TagIcon size={24} />}
                  emptyTitle={debouncedSearch ? 'No brands match your search' : 'No brands yet'}
                  emptyDescription={
                    debouncedSearch
                      ? 'Try a different name, or clear the search to see everything.'
                      : 'Create your first brand to start building the product catalog.'
                  }
                  emptyAction={
                    canWriteCatalog ? (
                      <Button size="sm" icon={<PlusIcon size={15} />} onClick={openCreate}>
                        Add brand
                      </Button>
                    ) : undefined
                  }
                  onRetry={refresh}
                />
              )}
            </tbody>
          </table>
        </div>

        {pagination && (
          <Pagination
            page={page}
            pageSize={limit}
            totalElements={pagination.totalElements}
            totalPages={pagination.totalPages}
            loading={loading}
            onPageChange={setPage}
            onPageSizeChange={setLimit}
          />
        )}
      </section>

      <BrandFormModal
        open={formOpen}
        brand={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          refresh();
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Delete brand"
        message={`Delete "${deleting?.name ?? ''}"? Brands that are still referenced by models or products may be rejected by the database.`}
        busy={deleteBusy}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />

      <Modal
        open={modelsBrand !== null}
        onClose={() => setModelsBrand(null)}
        title={`Models · ${modelsBrand?.name ?? ''}`}
        description="Loaded from GET /brands/{id}/models. This API response does not include model ids."
        size="sm"
      >
        {modelsLoading && (
          <div className="table-status">
            <Spinner size={22} />
            <span>Loading models…</span>
          </div>
        )}

        {!modelsLoading && modelsError && (
          <p className="text-danger">{modelsError}</p>
        )}

        {!modelsLoading && !modelsError && models.length === 0 && (
          <EmptyState
            icon={<LayersIcon size={22} />}
            title="No models for this brand"
            description="Create models from the Models page."
          />
        )}

        {!modelsLoading && !modelsError && models.length > 0 && (
          <ol className="plain-list">
            {models.map((model, index) => (
              <li className="plain-list__item" key={`${model.name}-${index}`}>
                <span className="plain-list__index">{index + 1}</span>
                <span>{model.name}</span>
              </li>
            ))}
          </ol>
        )}
      </Modal>
    </>
  );
}
