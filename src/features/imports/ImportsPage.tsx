import { useEffect, useState } from 'react';
import { listProducts } from '@/api/products';
import { deleteProductImport, listProductImports } from '@/api/imports';
import { usePermissions } from '@/auth/permissions';
import { ImportIcon, PencilIcon, PlusIcon, RefreshIcon, TrashIcon } from '@/components/Icons';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Badge } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/Form';
import { Pagination } from '@/components/ui/Pagination';
import { TableStatus } from '@/components/ui/TableStatus';
import { useToast } from '@/components/ui/Toast';
import { usePagedList } from '@/hooks/usePagedList';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency, formatDateTime, formatNumber, toNumber } from '@/lib/format';
import type { Product, ProductImport } from '@/types';
import { ImportFormModal } from './ImportFormModal';

export function ImportsPage() {
  const toast = useToast();
  const { canWriteCatalog, canDelete } = usePermissions();
  const showActions = canWriteCatalog || canDelete;
  const [products, setProducts] = useState<Product[]>([]);
  const [productFilter, setProductFilter] = useState('');

  const { items, pagination, loading, error, page, limit, setPage, setLimit, refresh } =
    usePagedList<ProductImport>(
      (params) =>
        listProductImports({
          ...params,
          productId: productFilter ? Number(productFilter) : undefined,
        }),
      { limit: 10, deps: [productFilter] },
    );

  useEffect(() => {
    let cancelled = false;
    listProducts({ page: 1, limit: 200 })
      .then((response) => {
        if (!cancelled) setProducts(response.list);
      })
      .catch(() => {
        // The filter remains usable without the product names.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProductImport | null>(null);
  const [deleting, setDeleting] = useState<ProductImport | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(record: ProductImport) {
    setEditing(record);
    setFormOpen(true);
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteProductImport(deleting.id);
      toast.success('Import record deleted.');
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
        eyebrow="Inventory"
        title="Stock imports"
        subtitle="A history of units received from suppliers, with the cost paid per unit."
        actions={
          canWriteCatalog ? (
            <Button icon={<PlusIcon size={16} />} onClick={openCreate}>
              New import
            </Button>
          ) : undefined
        }
      />

      <section className="card">
        <div className="card__toolbar">
          <div className="card__toolbar-title">
            <span className="card__toolbar-icon">
              <ImportIcon size={17} />
            </span>
            <div>
              <strong>Import history</strong>
              <p>Newest records come first from the API.</p>
            </div>
          </div>
          <div className="card__toolbar-actions">
            {pagination && <Badge tone="neutral">{formatNumber(pagination.totalElements)} records</Badge>}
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

        <div className="filter-bar">
          <label className="filter-bar__field" htmlFor="import-product-filter">
            <span>Product</span>
            <Select
              id="import-product-filter"
              value={productFilter}
              onChange={(event) => {
                setProductFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All products</option>
              {[...products]
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} (#{product.id})
                  </option>
                ))}
            </Select>
          </label>
          {productFilter && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setProductFilter('');
                setPage(1);
              }}
            >
              Clear filter
            </Button>
          )}
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Product</th>
                <th className="table__right">Units</th>
                <th className="table__right">Price / unit</th>
                <th className="table__right">Total cost</th>
                {showActions && <th className="table__right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((record) => {
                const units = toNumber(record.importUnit);
                const price = toNumber(record.pricePerUnit);
                return (
                  <tr key={record.id}>
                    <td>
                      <div className="cell-primary">{formatDateTime(record.dateImport)}</div>
                      <div className="cell-sub mono">#{record.id}</div>
                    </td>
                    <td>
                      {record.product ? (
                        <div>
                          <div className="cell-primary">{record.product.name}</div>
                          <div className="cell-sub mono">Product #{record.product.id}</div>
                        </div>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td className="table__right">{formatNumber(units)}</td>
                    <td className="table__right">{formatCurrency(price)}</td>
                    <td className="table__right">
                      <strong>{formatCurrency(units * price)}</strong>
                    </td>
                    {showActions && (
                      <td>
                        <div className="table__actions">
                          {canWriteCatalog && (
                            <button
                              type="button"
                              className="icon-btn"
                              title="Edit import record"
                              aria-label={`Edit import record #${record.id}`}
                              onClick={() => openEdit(record)}
                            >
                              <PencilIcon size={16} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              className="icon-btn icon-btn--danger"
                              title="Delete import record"
                              aria-label={`Delete import record #${record.id}`}
                              onClick={() => setDeleting(record)}
                            >
                              <TrashIcon size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}

              {(loading || error || items.length === 0) && (
                <TableStatus
                  colSpan={showActions ? 6 : 5}
                  loading={loading}
                  error={error}
                  empty={!loading && !error && items.length === 0}
                  emptyIcon={<ImportIcon size={24} />}
                  emptyTitle={productFilter ? 'No imports for this product' : 'No stock imports yet'}
                  emptyDescription={
                    productFilter
                      ? 'Clear the filter or choose another product.'
                      : 'Record the first shipment to keep purchase costs and stock history.'
                  }
                  emptyAction={
                    canWriteCatalog ? (
                      <Button size="sm" icon={<PlusIcon size={15} />} onClick={openCreate}>
                        New import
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

      <ImportFormModal
        open={formOpen}
        productImport={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          refresh();
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Delete import record"
        message={`Delete import record #${deleting?.id ?? ''}? This removes it from the stock history.`}
        busy={deleteBusy}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
