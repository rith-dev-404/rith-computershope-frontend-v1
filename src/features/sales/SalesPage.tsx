import { useState } from 'react';
import { deleteSale, listSales } from '@/api/sales';
import { usePermissions } from '@/auth/permissions';
import {
  EyeIcon,
  PencilIcon,
  PlusIcon,
  ReceiptIcon,
  RefreshIcon,
  TrashIcon,
} from '@/components/Icons';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Badge } from '@/components/ui/Feedback';
import { Pagination } from '@/components/ui/Pagination';
import { TableStatus } from '@/components/ui/TableStatus';
import { useToast } from '@/components/ui/Toast';
import { usePagedList } from '@/hooks/usePagedList';
import { getErrorMessage } from '@/lib/errors';
import { formatDateTime, formatNumber } from '@/lib/format';
import type { Sale } from '@/types';
import { SaleDetailsModal } from './SaleDetailsModal';
import { SaleFormModal } from './SaleFormModal';

export function SalesPage() {
  const toast = useToast();
  const { canEditSales, canDelete } = usePermissions();
  const { items, pagination, loading, error, page, limit, setPage, setLimit, refresh } =
    usePagedList<Sale>((params) => listSales(params), { limit: 10 });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Sale | null>(null);
  const [deleting, setDeleting] = useState<Sale | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [detailsSale, setDetailsSale] = useState<Sale | null>(null);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(sale: Sale) {
    setEditing(sale);
    setFormOpen(true);
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteSale(deleting.id);
      toast.success(`Sale #${deleting.id} deleted.`);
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
        eyebrow="Sales"
        title="Sales"
        subtitle="Record completed transactions and inspect the products sold in each one."
        actions={
          <Button icon={<PlusIcon size={16} />} onClick={openCreate}>
            New sale
          </Button>
        }
      />

      <section className="card">
        <div className="card__toolbar">
          <div className="card__toolbar-title">
            <span className="card__toolbar-icon">
              <ReceiptIcon size={17} />
            </span>
            <div>
              <strong>All sales</strong>
              <p>
                {canEditSales
                  ? 'Open a sale to view or manage its line items.'
                  : 'Open a sale to view its line items or add new lines.'}
              </p>
            </div>
          </div>
          <div className="card__toolbar-actions">
            {pagination && <Badge tone="neutral">{formatNumber(pagination.totalElements)} sales</Badge>}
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
                <th>Sold date &amp; time</th>
                <th className="table__right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((sale) => (
                <tr key={sale.id}>
                  <td>
                    <span className="mono">#{sale.id}</span>
                  </td>
                  <td>
                    <div className="cell-primary">{formatDateTime(sale.soldDate)}</div>
                  </td>
                  <td>
                    <div className="table__actions">
                      <button
                        type="button"
                        className="icon-btn"
                        title="View sale details"
                        aria-label={`View details for sale #${sale.id}`}
                        onClick={() => setDetailsSale(sale)}
                      >
                        <EyeIcon size={16} />
                      </button>
                      {canEditSales && (
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit sale"
                          aria-label={`Edit sale #${sale.id}`}
                          onClick={() => openEdit(sale)}
                        >
                          <PencilIcon size={16} />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          title="Delete sale"
                          aria-label={`Delete sale #${sale.id}`}
                          onClick={() => setDeleting(sale)}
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
                  emptyIcon={<ReceiptIcon size={24} />}
                  emptyTitle="No sales yet"
                  emptyDescription="Create a sale and add the products that were sold."
                  emptyAction={
                    <Button size="sm" icon={<PlusIcon size={15} />} onClick={openCreate}>
                      New sale
                    </Button>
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

      <SaleFormModal
        open={formOpen}
        sale={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          refresh();
        }}
      />

      <SaleDetailsModal
        open={detailsSale !== null}
        sale={detailsSale}
        onClose={() => setDetailsSale(null)}
        onChanged={refresh}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Delete sale"
        message={`Delete sale #${deleting?.id ?? ''}? Lines linked to this sale may prevent deletion.`}
        busy={deleteBusy}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
