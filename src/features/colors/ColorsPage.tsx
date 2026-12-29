import { useState } from 'react';
import { deleteColor, listColors } from '@/api/colors';
import { usePermissions } from '@/auth/permissions';
import { PaletteIcon, PencilIcon, PlusIcon, RefreshIcon, TrashIcon } from '@/components/Icons';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Badge } from '@/components/ui/Feedback';
import { Pagination } from '@/components/ui/Pagination';
import { TableStatus } from '@/components/ui/TableStatus';
import { useToast } from '@/components/ui/Toast';
import { usePagedList } from '@/hooks/usePagedList';
import { getErrorMessage } from '@/lib/errors';
import { formatNumber } from '@/lib/format';
import type { Color } from '@/types';
import { ColorFormModal } from './ColorFormModal';

export function ColorsPage() {
  const toast = useToast();
  const { canWriteCatalog, canDelete } = usePermissions();
  const showActions = canWriteCatalog || canDelete;
  const { items, pagination, loading, error, page, limit, setPage, setLimit, refresh } =
    usePagedList<Color>((params) => listColors(params), { limit: 10 });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Color | null>(null);
  const [deleting, setDeleting] = useState<Color | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(color: Color) {
    setEditing(color);
    setFormOpen(true);
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteColor(deleting.id);
      toast.success(`Color "${deleting.name}" deleted.`);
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
        title="Colors"
        subtitle="A simple palette used when creating products. This endpoint supports pagination only, so there is no text search."
        actions={
          canWriteCatalog ? (
            <Button icon={<PlusIcon size={16} />} onClick={openCreate}>
              Add color
            </Button>
          ) : undefined
        }
      />

      <section className="card">
        <div className="card__toolbar">
          <div className="card__toolbar-title">
            <span className="card__toolbar-icon">
              <PaletteIcon size={17} />
            </span>
            <div>
              <strong>All colors</strong>
              <p>Colors are shared across every product.</p>
            </div>
          </div>
          <div className="card__toolbar-actions">
            {pagination && <Badge tone="neutral">{formatNumber(pagination.totalElements)} colors</Badge>}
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
                {showActions && <th className="table__right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {items.map((color) => (
                <tr key={color.id}>
                  <td>
                    <span className="mono">#{color.id}</span>
                  </td>
                  <td>
                    <div className="color-cell">
                      <span
                        className="color-dot color-dot--lg"
                        style={{ background: color.name.toLowerCase() }}
                      />
                      <span className="cell-primary">{color.name}</span>
                    </div>
                  </td>
                  {showActions && (
                    <td>
                      <div className="table__actions">
                        {canWriteCatalog && (
                          <button
                            type="button"
                            className="icon-btn"
                            title="Edit color"
                            aria-label={`Edit ${color.name}`}
                            onClick={() => openEdit(color)}
                          >
                            <PencilIcon size={16} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            title="Delete color"
                            aria-label={`Delete ${color.name}`}
                            onClick={() => setDeleting(color)}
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
                  colSpan={showActions ? 3 : 2}
                  loading={loading}
                  error={error}
                  empty={!loading && !error && items.length === 0}
                  emptyIcon={<PaletteIcon size={24} />}
                  emptyTitle="No colors yet"
                  emptyDescription={
                    canWriteCatalog
                      ? 'Add a color so products can reference it.'
                      : 'No colors have been added to the palette yet.'
                  }
                  emptyAction={
                    canWriteCatalog ? (
                      <Button size="sm" icon={<PlusIcon size={15} />} onClick={openCreate}>
                        Add color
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

      <ColorFormModal
        open={formOpen}
        color={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          refresh();
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Delete color"
        message={`Delete "${deleting?.name ?? ''}"? Colors referenced by products may not be removable.`}
        busy={deleteBusy}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
