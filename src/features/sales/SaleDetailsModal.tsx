import { useCallback, useEffect, useState } from 'react';
import { deleteSaleDetail } from '@/api/saleDetails';
import { listSaleDetailsBySale } from '@/api/sales';
import { usePermissions } from '@/auth/permissions';
import {
  PencilIcon,
  PlusIcon,
  ReceiptIcon,
  RefreshIcon,
  TrashIcon,
} from '@/components/Icons';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Badge, EmptyState } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency, formatDateTime, formatNumber, toNumber } from '@/lib/format';
import type { Sale, SaleDetail } from '@/types';
import { SaleDetailFormModal } from '../saleDetails/SaleDetailFormModal';

interface SaleDetailsModalProps {
  open: boolean;
  sale: Sale | null;
  onClose: () => void;
  onChanged: () => void;
}

export function SaleDetailsModal({ open, sale, onClose, onChanged }: SaleDetailsModalProps) {
  const toast = useToast();
  const { canEditSales, canDelete } = usePermissions();
  const showActions = canEditSales || canDelete;
  const [details, setDetails] = useState<SaleDetail[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SaleDetail | null>(null);
  const [deleting, setDeleting] = useState<SaleDetail | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    if (!sale) return;
    setLoading(true);
    setError(null);
    try {
      setDetails(await listSaleDetailsBySale(sale.id));
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [sale]);

  useEffect(() => {
    if (open && sale) void load();
  }, [open, sale, load]);

  const total = details.reduce((sum, line) => sum + toNumber(line.amount), 0);
  const totalUnits = details.reduce((sum, line) => sum + toNumber(line.unit), 0);

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteSaleDetail(deleting.id);
      toast.success('Sale line deleted.');
      setDeleting(null);
      await load();
      onChanged();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={`Sale #${sale?.id ?? ''} details`}
        description={
          sale?.soldDate ? `Sold on ${formatDateTime(sale.soldDate)}` : 'Line items of this sale.'
        }
        size="lg"
        footer={
          <>
            <div className="modal__footer-totals">
              <Badge tone="neutral">{formatNumber(totalUnits)} units</Badge>
              <strong>{formatCurrency(total)}</strong>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshIcon size={15} />}
              onClick={() => void load()}
              disabled={loading}
            >
              Refresh
            </Button>
            <Button icon={<PlusIcon size={15} />} onClick={() => { setEditing(null); setFormOpen(true); }}>
              Add line
            </Button>
          </>
        }
      >
        {loading && (
          <div className="table-status">
            <Spinner size={22} />
            <span>Loading sale details…</span>
          </div>
        )}

        {!loading && error && <p className="text-danger">{error}</p>}

        {!loading && !error && details.length === 0 && (
          <EmptyState
            icon={<ReceiptIcon size={24} />}
            title="No lines for this sale"
            description="Add products sold in this transaction."
            action={
              <Button size="sm" icon={<PlusIcon size={15} />} onClick={() => { setEditing(null); setFormOpen(true); }}>
                Add line
              </Button>
            }
          />
        )}

        {!loading && !error && details.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="table__id">ID</th>
                  <th>Product</th>
                  <th className="table__right">Units</th>
                  <th className="table__right">Amount</th>
                  {showActions && <th className="table__right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {details.map((line) => (
                  <tr key={line.id}>
                    <td>
                      <span className="mono">#{line.id}</span>
                    </td>
                    <td>
                      {line.product ? (
                        <div>
                          <div className="cell-primary">{line.product.name}</div>
                          <div className="cell-sub mono">Product #{line.product.id}</div>
                        </div>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td className="table__right">{formatNumber(line.unit)}</td>
                    <td className="table__right">{formatCurrency(line.amount)}</td>
                    {showActions && (
                      <td>
                        <div className="table__actions">
                          {canEditSales && (
                            <button
                              type="button"
                              className="icon-btn"
                              title="Edit sale line"
                              onClick={() => { setEditing(line); setFormOpen(true); }}
                            >
                              <PencilIcon size={16} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              className="icon-btn icon-btn--danger"
                              title="Delete sale line"
                              onClick={() => setDeleting(line)}
                            >
                              <TrashIcon size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <SaleDetailFormModal
        open={formOpen}
        saleDetail={editing}
        defaultSaleId={sale?.id ?? null}
        onClose={() => setFormOpen(false)}
        onSaved={async () => {
          setFormOpen(false);
          await load();
          onChanged();
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Delete sale line"
        message={`Delete sale line #${deleting?.id ?? ''}?`}
        busy={deleteBusy}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
