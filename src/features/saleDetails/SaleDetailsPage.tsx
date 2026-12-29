import { useEffect, useState } from 'react';
import { listProducts } from '@/api/products';
import { listSales } from '@/api/sales';
import { deleteSaleDetail, listSaleDetails } from '@/api/saleDetails';
import { usePermissions } from '@/auth/permissions';
import {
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
import { Select } from '@/components/ui/Form';
import { Pagination } from '@/components/ui/Pagination';
import { TableStatus } from '@/components/ui/TableStatus';
import { useToast } from '@/components/ui/Toast';
import { usePagedList } from '@/hooks/usePagedList';
import { getErrorMessage } from '@/lib/errors';
import { formatCurrency, formatDateTime, formatNumber, toNumber } from '@/lib/format';
import type { Product, Sale, SaleDetail } from '@/types';
import { SaleDetailFormModal } from './SaleDetailFormModal';

export function SaleDetailsPage() {
  const toast = useToast();
  const { canEditSales, canDelete } = usePermissions();
  const showActions = canEditSales || canDelete;

  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [filterError, setFilterError] = useState<string | null>(null);

  const [saleFilter, setSaleFilter] = useState('');
  const [productFilter, setProductFilter] = useState('');

  const { items, pagination, loading, error, page, limit, setPage, setLimit, refresh } =
    usePagedList<SaleDetail>(
      (params) =>
        listSaleDetails({
          ...params,
          saleId: saleFilter ? Number(saleFilter) : undefined,
          productId: productFilter ? Number(productFilter) : undefined,
        }),
      { limit: 10, deps: [saleFilter, productFilter] },
    );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SaleDetail | null>(null);
  const [deleting, setDeleting] = useState<SaleDetail | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listSales({ page: 1, limit: 200 }), listProducts({ page: 1, limit: 200 })])
      .then(([salesPage, productsPage]) => {
        if (!cancelled) {
          setSales(salesPage.list);
          setProducts(productsPage.list);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) setFilterError(getErrorMessage(cause));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(detail: SaleDetail) {
    setEditing(detail);
    setFormOpen(true);
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteSaleDetail(deleting.id);
      toast.success('Sale line deleted.');
      setDeleting(null);
      if (items.length === 1 && page > 1) setPage(page - 1);
      else refresh();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setDeleteBusy(false);
    }
  }

  const hasFilter = Boolean(saleFilter || productFilter);

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Sale details"
        subtitle="Every product line in a sale. Filter by a sale or a product, or add a new line."
        actions={
          <Button icon={<PlusIcon size={16} />} onClick={openCreate}>
            Add sale line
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
              <strong>Sale lines</strong>
              <p>
                {hasFilter
                  ? 'Showing lines for the selected filter.'
                  : 'Filter by one sale or one product at a time.'}
              </p>
            </div>
          </div>
          <div className="card__toolbar-actions">
            {pagination && <Badge tone="neutral">{formatNumber(pagination.totalElements)} lines</Badge>}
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
          <label className="filter-bar__field" htmlFor="filter-sale">
            <span>Sale</span>
            <Select
              id="filter-sale"
              value={saleFilter}
              onChange={(event) => {
                setSaleFilter(event.target.value);
                if (event.target.value) setProductFilter('');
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

          <label className="filter-bar__field" htmlFor="filter-product">
            <span>Product</span>
            <Select
              id="filter-product"
              value={productFilter}
              onChange={(event) => {
                setProductFilter(event.target.value);
                if (event.target.value) setSaleFilter('');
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

          {hasFilter && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSaleFilter('');
                setProductFilter('');
                setPage(1);
              }}
            >
              Clear filters
            </Button>
          )}
        </div>

        {filterError && <p className="form-warning">Could not load filter options: {filterError}</p>}

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th className="table__id">ID</th>
                <th>Sale</th>
                <th>Product</th>
                <th className="table__right">Units</th>
                <th className="table__right">Amount</th>
                {showActions && <th className="table__right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((line) => (
                <tr key={line.id}>
                  <td>
                    <span className="mono">#{line.id}</span>
                  </td>
                  <td>
                    {line.sale ? (
                      <div>
                        <div className="cell-primary">Sale #{line.sale.id}</div>
                        <div className="cell-sub">{formatDateTime(line.sale.soldDate)}</div>
                      </div>
                    ) : (
                      <span className="muted">—</span>
                    )}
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
                  <td className="table__right">{formatNumber(toNumber(line.unit))}</td>
                  <td className="table__right">
                    <strong>{formatCurrency(line.amount)}</strong>
                  </td>
                  {showActions && (
                    <td>
                      <div className="table__actions">
                        {canEditSales && (
                          <button
                            type="button"
                            className="icon-btn"
                            title="Edit sale line"
                            aria-label={`Edit sale line #${line.id}`}
                            onClick={() => openEdit(line)}
                          >
                            <PencilIcon size={16} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            title="Delete sale line"
                            aria-label={`Delete sale line #${line.id}`}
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

              {(loading || error || items.length === 0) && (
                <TableStatus
                  colSpan={showActions ? 6 : 5}
                  loading={loading}
                  error={error}
                  empty={!loading && !error && items.length === 0}
                  emptyIcon={<ReceiptIcon size={24} />}
                  emptyTitle={hasFilter ? 'No lines match this filter' : 'No sale lines yet'}
                  emptyDescription={
                    hasFilter
                      ? 'Clear the filter or choose another sale/product.'
                      : 'Create a sale line to link a product to a sale.'
                  }
                  emptyAction={
                    <Button size="sm" icon={<PlusIcon size={15} />} onClick={openCreate}>
                      Add sale line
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

      <SaleDetailFormModal
        open={formOpen}
        saleDetail={editing}
        defaultSaleId={saleFilter ? Number(saleFilter) : null}
        defaultProductId={productFilter ? Number(productFilter) : null}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          refresh();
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
