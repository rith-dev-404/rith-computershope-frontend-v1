import { ChevronLeftIcon, ChevronRightIcon } from '@/components/Icons';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';

type PageToken = number | 'gap';

function buildPages(current: number, total: number): PageToken[] {
  if (total <= 1) return [1];
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);

  const tokens: PageToken[] = [1];
  const from = Math.max(2, current - 1);
  const to = Math.min(total - 1, current + 1);

  if (from > 2) tokens.push('gap');
  for (let page = from; page <= to; page += 1) tokens.push(page);
  if (to < total - 1) tokens.push('gap');
  tokens.push(total);

  return tokens;
}

interface PaginationProps {
  page: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  loading?: boolean;
  pageSizeOptions?: number[];
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}

export function Pagination({
  page,
  pageSize,
  totalElements,
  totalPages,
  loading = false,
  pageSizeOptions = [5, 10, 20, 50],
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const start = totalElements === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = totalElements === 0 ? 0 : Math.min(page * pageSize, totalElements);
  const pages = buildPages(page, Math.max(totalPages, 1));

  return (
    <div className="pagination">
      <p className="pagination__info">
        Showing <strong>{formatNumber(start)}</strong>–<strong>{formatNumber(end)}</strong> of{' '}
        <strong>{formatNumber(totalElements)}</strong>
      </p>

      <div className="pagination__controls">
        {onPageSizeChange && (
          <label className="pagination__size">
            <span>Rows</span>
            <select
              className="select select--sm"
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              disabled={loading}
            >
              {pageSizeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="pagination__pages">
          <button
            type="button"
            className="page-btn"
            onClick={() => onPageChange(page - 1)}
            disabled={loading || page <= 1}
            aria-label="Previous page"
          >
            <ChevronLeftIcon size={16} />
          </button>

          {pages.map((token, index) =>
            token === 'gap' ? (
              <span className="page-gap" key={`gap-${index}`}>
                …
              </span>
            ) : (
              <button
                type="button"
                key={token}
                className={cn('page-btn', token === page && 'page-btn--active')}
                onClick={() => onPageChange(token)}
                disabled={loading}
                aria-current={token === page ? 'page' : undefined}
              >
                {token}
              </button>
            ),
          )}

          <button
            type="button"
            className="page-btn"
            onClick={() => onPageChange(page + 1)}
            disabled={loading || page >= totalPages}
            aria-label="Next page"
          >
            <ChevronRightIcon size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
