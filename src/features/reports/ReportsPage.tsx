import { useEffect, useState } from 'react';
import { listSales } from '@/api/sales';
import { deleteReport, listReports } from '@/api/reports';
import { usePermissions } from '@/auth/permissions';
import { PencilIcon, PlusIcon, RefreshIcon, ReportIcon, TrashIcon } from '@/components/Icons';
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
import type { Report, Sale } from '@/types';
import { ReportFormModal } from './ReportFormModal';

export function ReportsPage() {
  const toast = useToast();
  const { canDelete } = usePermissions();
  const [sales, setSales] = useState<Sale[]>([]);
  const [saleFilter, setSaleFilter] = useState('');

  const { items, pagination, loading, error, page, limit, setPage, setLimit, refresh } =
    usePagedList<Report>(
      (params) =>
        listReports({
          ...params,
          saleId: saleFilter ? Number(saleFilter) : undefined,
        }),
      { limit: 10, deps: [saleFilter] },
    );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Report | null>(null);
  const [deleting, setDeleting] = useState<Report | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listSales({ page: 1, limit: 200 })
      .then((response) => {
        if (!cancelled) setSales(response.list);
      })
      .catch(() => {
        // The report list remains usable without the sale filter labels.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(report: Report) {
    setEditing(report);
    setFormOpen(true);
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteReport(deleting.id);
      toast.success(`Report #${deleting.id} deleted.`);
      setDeleting(null);
      if (items.length === 1 && page > 1) setPage(page - 1);
      else refresh();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setDeleteBusy(false);
    }
  }

  const totalRevenue = items.reduce((sum, report) => sum + toNumber(report.totalAmount), 0);

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Reports"
        subtitle="Sales summaries with totals and notes, linked to each completed transaction."
        actions={
          <Button icon={<PlusIcon size={16} />} onClick={openCreate}>
            New report
          </Button>
        }
      />

      <section className="card">
        <div className="card__toolbar">
          <div className="card__toolbar-title">
            <span className="card__toolbar-icon">
              <ReportIcon size={17} />
            </span>
            <div>
              <strong>Sales reports</strong>
              <p>Filter by a sale, or create a report to summarize its line totals.</p>
            </div>
          </div>
          <div className="card__toolbar-actions">
            {pagination && <Badge tone="neutral">{formatNumber(pagination.totalElements)} reports</Badge>}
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
          <label className="filter-bar__field" htmlFor="report-sale-filter">
            <span>Sale</span>
            <Select
              id="report-sale-filter"
              value={saleFilter}
              onChange={(event) => {
                setSaleFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All sales</option>
              {sales.map((sale) => (
                <option key={sale.id} value={sale.id}>
                  Sale #{sale.id} — {formatDateTime(sale.soldDate)}
                </option>
              ))}
            </Select>
          </label>
          {saleFilter && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSaleFilter('');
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
                <th className="table__id">ID</th>
                <th>Report date</th>
                <th>Sale</th>
                <th className="table__right">Units</th>
                <th className="table__right">Total amount</th>
                <th>Note</th>
                <th className="table__right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((report) => {
                const sale = report.sale ?? (report.saleId != null ? { id: report.saleId, soldDate: null } : null);
                return (
                  <tr key={report.id}>
                    <td>
                      <span className="mono">#{report.id}</span>
                    </td>
                    <td>
                      <div className="cell-primary">{formatDateTime(report.reportDate)}</div>
                    </td>
                    <td>
                      {sale ? (
                        <div>
                          <div className="cell-primary">Sale #{sale.id}</div>
                          <div className="cell-sub">{formatDateTime(sale.soldDate)}</div>
                        </div>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td className="table__right">{formatNumber(toNumber(report.totalUnit))}</td>
                    <td className="table__right">
                      <strong>{formatCurrency(report.totalAmount)}</strong>
                    </td>
                    <td>
                      {report.note ? (
                        <span className="cell-primary">{report.note}</span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      <div className="table__actions">
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit report"
                          aria-label={`Edit report #${report.id}`}
                          onClick={() => openEdit(report)}
                        >
                          <PencilIcon size={16} />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            title="Delete report"
                            aria-label={`Delete report #${report.id}`}
                            onClick={() => setDeleting(report)}
                          >
                            <TrashIcon size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {(loading || error || items.length === 0) && (
                <TableStatus
                  colSpan={7}
                  loading={loading}
                  error={error}
                  empty={!loading && !error && items.length === 0}
                  emptyIcon={<ReportIcon size={24} />}
                  emptyTitle={saleFilter ? 'No reports for this sale' : 'No reports yet'}
                  emptyDescription={
                    saleFilter
                      ? 'Clear the filter or choose another sale.'
                      : 'Create a report to summarize a sale and its totals.'
                  }
                  emptyAction={
                    <Button size="sm" icon={<PlusIcon size={15} />} onClick={openCreate}>
                      New report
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

        {!loading && items.length > 0 && (
          <div className="filter-bar">
            <span className="muted">
              Total on this page: <strong>{formatCurrency(totalRevenue)}</strong>
            </span>
          </div>
        )}
      </section>

      <ReportFormModal
        open={formOpen}
        report={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          refresh();
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Delete report"
        message={`Delete report #${deleting?.id ?? ''}?`}
        busy={deleteBusy}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
