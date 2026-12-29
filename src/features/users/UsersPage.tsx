import { useState } from 'react';
import { deleteUser, listUsers } from '@/api/users';
import { useAuth } from '@/auth/AuthContext';
import { roleBadgeTone, roleLabel } from '@/auth/permissions';
import { PencilIcon, PlusIcon, RefreshIcon, TrashIcon, UsersIcon } from '@/components/Icons';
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
import type { UserDTO } from '@/types';
import { UserFormModal } from './UserFormModal';

export function UsersPage() {
  const toast = useToast();
  const { user: currentUser } = useAuth();
  const { items, pagination, loading, error, page, limit, setPage, setLimit, refresh } =
    usePagedList<UserDTO>((params) => listUsers(params), { limit: 10 });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<UserDTO | null>(null);
  const [deleting, setDeleting] = useState<UserDTO | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(user: UserDTO) {
    setEditing(user);
    setFormOpen(true);
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteUser(deleting.id);
      toast.success(`User "${deleting.username}" deleted.`);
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
        eyebrow="Administration"
        title="Users"
        subtitle="Create and manage ADMIN, STAFF, and SALER accounts. Only ADMIN can access this page."
        actions={
          <Button icon={<PlusIcon size={16} />} onClick={openCreate}>
            Add user
          </Button>
        }
      />

      <section className="card">
        <div className="card__toolbar">
          <div className="card__toolbar-title">
            <span className="card__toolbar-icon">
              <UsersIcon size={17} />
            </span>
            <div>
              <strong>Accounts</strong>
              <p>Disable an account to revoke access immediately, even with an active token.</p>
            </div>
          </div>
          <div className="card__toolbar-actions">
            {pagination && <Badge tone="neutral">{formatNumber(pagination.totalElements)} users</Badge>}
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
                <th>Username</th>
                <th>Role</th>
                <th>Status</th>
                <th className="table__right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((user) => {
                const isSelf = currentUser?.id === user.id;
                return (
                  <tr key={user.id}>
                    <td>
                      <span className="mono">#{user.id}</span>
                    </td>
                    <td>
                      <div className="cell-primary">{user.username}</div>
                      {isSelf && <div className="cell-sub">You</div>}
                    </td>
                    <td>
                      <Badge tone={roleBadgeTone(user.role)}>{roleLabel(user.role)}</Badge>
                    </td>
                    <td>
                      <Badge tone={user.enabled ? 'success' : 'danger'}>
                        {user.enabled ? 'Active' : 'Disabled'}
                      </Badge>
                    </td>
                    <td>
                      <div className="table__actions">
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit user"
                          aria-label={`Edit ${user.username}`}
                          onClick={() => openEdit(user)}
                        >
                          <PencilIcon size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          title={isSelf ? 'You cannot delete your own account' : 'Delete user'}
                          aria-label={`Delete ${user.username}`}
                          disabled={isSelf}
                          onClick={() => setDeleting(user)}
                        >
                          <TrashIcon size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {(loading || error || items.length === 0) && (
                <TableStatus
                  colSpan={5}
                  loading={loading}
                  error={error}
                  empty={!loading && !error && items.length === 0}
                  emptyIcon={<UsersIcon size={24} />}
                  emptyTitle="No users yet"
                  emptyDescription="Create your first staff or saler account."
                  emptyAction={
                    <Button size="sm" icon={<PlusIcon size={15} />} onClick={openCreate}>
                      Add user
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

      <UserFormModal
        open={formOpen}
        user={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          refresh();
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Delete user"
        message={`Delete user "${deleting?.username ?? ''}"? This account will no longer be able to log in.`}
        busy={deleteBusy}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
