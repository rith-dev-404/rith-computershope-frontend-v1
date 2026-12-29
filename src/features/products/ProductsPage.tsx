import { useState } from 'react';
import { deleteProduct, listProducts } from '@/api/products';
import { usePermissions } from '@/auth/permissions';
import { PackageIcon, PencilIcon, PlusIcon, RefreshIcon, TrashIcon } from '@/components/Icons';
import { PageHeader } from '@/components/PageHeader';
import { ProductThumb } from '@/components/ProductThumb';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Badge } from '@/components/ui/Feedback';
import type { BadgeTone } from '@/components/ui/Feedback';
import { Pagination } from '@/components/ui/Pagination';
import { TableStatus } from '@/components/ui/TableStatus';
import { useToast } from '@/components/ui/Toast';
import { usePagedList } from '@/hooks/usePagedList';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency, formatNumber, toNumber } from '@/lib/format';
import type { Product } from '@/types';
import { ProductFormModal } from './ProductFormModal';

const LOW_STOCK_THRESHOLD = 5;

function stockTone(units: number): BadgeTone {
  if (units <= 0) return 'danger';
  if (units <= LOW_STOCK_THRESHOLD) return 'warning';
  return 'success';
}

function stockLabel(units: number): string {
  if (units <= 0) return 'Out of stock';
  if (units <= LOW_STOCK_THRESHOLD) return 'Low stock';
  return 'In stock';
}

export function ProductsPage() {
  const toast = useToast();
  const { canWriteCatalog, canDelete } = usePermissions();
  const showActions = canWriteCatalog || canDelete;
  const { items, pagination, loading, error, page, limit, setPage, setLimit, refresh } =
    usePagedList<Product>((params) => listProducts(params), { limit: 10 });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setFormOpen(true);
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteProduct(deleting.id);
      toast.success(`Product "${deleting.name}" deleted.`);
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
        title="Products"
        subtitle="Every item in the shop, including stock levels, price, color and model. This endpoint is paginated only."
        actions={
          canWriteCatalog ? (
            <Button icon={<PlusIcon size={16} />} onClick={openCreate}>
              Add product
            </Button>
          ) : undefined
        }
      />

      <section className="card">
        <div className="card__toolbar">
          <div className="card__toolbar-title">
            <span className="card__toolbar-icon">
              <PackageIcon size={17} />
            </span>
            <div>
              <strong>Inventory catalog</strong>
              <p>Stock below {LOW_STOCK_THRESHOLD} units is highlighted.</p>
            </div>
          </div>
          <div className="card__toolbar-actions">
            {pagination && <Badge tone="neutral">{formatNumber(pagination.totalElements)} products</Badge>}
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
                <th>Product</th>
                <th>Model</th>
                <th>Color</th>
                <th>Stock</th>
                <th className="table__right">Price</th>
                {showActions && <th className="table__right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((product) => {
                const units = toNumber(product.availableUnit);
                return (
                  <tr key={product.id}>
                    <td>
                      <div className="cell-product">
                        <ProductThumb src={product.imagePath} alt={product.name} size="sm" />
                        <div>
                          <div className="cell-primary">{product.name}</div>
                          <div className="cell-sub mono">#{product.id}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {product.model ? (
                        <div>
                          <div>{product.model.name}</div>
                          {product.model.brand?.name && (
                            <div className="cell-sub">{product.model.brand.name}</div>
                          )}
                        </div>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      {product.color ? (
                        <div className="color-cell">
                          <span
                            className="color-dot"
                            style={{ background: product.color.name.toLowerCase() }}
                          />
                          <span>{product.color.name}</span>
                        </div>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      <div className="stock-cell">
                        <Badge tone={stockTone(units)}>{stockLabel(units)}</Badge>
                        <span className="cell-sub">{formatNumber(units)} units</span>
                      </div>
                    </td>
                    <td className="table__right">
                      <strong>{formatCurrency(product.saleUnitPrice)}</strong>
                    </td>
                    {showActions && (
                      <td>
                        <div className="table__actions">
                          {canWriteCatalog && (
                            <button
                              type="button"
                              className="icon-btn"
                              title="Edit product"
                              aria-label={`Edit ${product.name}`}
                              onClick={() => openEdit(product)}
                            >
                              <PencilIcon size={16} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              className="icon-btn icon-btn--danger"
                              title="Delete product"
                              aria-label={`Delete ${product.name}`}
                              onClick={() => setDeleting(product)}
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
                  emptyIcon={<PackageIcon size={24} />}
                  emptyTitle="No products yet"
                  emptyDescription={
                    canWriteCatalog
                      ? 'Add your first product to start tracking stock and prices.'
                      : 'No products have been added to the catalog yet.'
                  }
                  emptyAction={
                    canWriteCatalog ? (
                      <Button size="sm" icon={<PlusIcon size={15} />} onClick={openCreate}>
                        Add product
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

      <ProductFormModal
        open={formOpen}
        product={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          refresh();
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Delete product"
        message={`Delete "${deleting?.name ?? ''}"? Products referenced by import history or sales may be rejected by the database.`}
        busy={deleteBusy}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
