import type { ReactNode } from 'react';
import { AlertIcon } from '@/components/Icons';
import { Button } from './Button';
import { EmptyState } from './Feedback';
import { Spinner } from './Spinner';

interface TableStatusProps {
  colSpan: number;
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyIcon?: ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  onRetry?: () => void;
}

/** Renders the loading / error / empty <tr> used inside every data table. */
export function TableStatus({
  colSpan,
  loading = false,
  error = null,
  empty = false,
  emptyIcon,
  emptyTitle = 'No records found',
  emptyDescription,
  emptyAction,
  onRetry,
}: TableStatusProps) {
  if (loading) {
    return (
      <tr>
        <td colSpan={colSpan}>
          <div className="table-status">
            <Spinner size={22} />
            <span>Loading data…</span>
          </div>
        </td>
      </tr>
    );
  }

  if (error) {
    return (
      <tr>
        <td colSpan={colSpan}>
          <div className="table-status table-status--error">
            <AlertIcon size={22} />
            <div className="table-status__body">
              <strong>Could not load this list</strong>
              <p>{error}</p>
            </div>
            {onRetry && (
              <Button size="sm" variant="secondary" onClick={onRetry}>
                Retry
              </Button>
            )}
          </div>
        </td>
      </tr>
    );
  }

  if (empty) {
    return (
      <tr>
        <td colSpan={colSpan}>
          <EmptyState
            icon={emptyIcon}
            title={emptyTitle}
            description={emptyDescription}
            action={emptyAction}
          />
        </td>
      </tr>
    );
  }

  return null;
}
