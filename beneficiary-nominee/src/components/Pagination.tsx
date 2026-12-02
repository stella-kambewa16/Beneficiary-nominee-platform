import { useId } from 'react'
import { Icon } from './Icon'
import { PAGE_SIZE_OPTIONS } from '../lib/pagination'

interface PaginationProps {
  page: number
  pageCount: number
  pageSize: number
  totalItems: number
  start: number
  end: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  itemLabel?: string
  pageSizeOptions?: readonly number[]
}

export function Pagination({
  page,
  pageCount,
  pageSize,
  totalItems,
  start,
  end,
  onPageChange,
  onPageSizeChange,
  itemLabel = 'items',
  pageSizeOptions = PAGE_SIZE_OPTIONS,
}: PaginationProps) {
  const selectId = useId()

  if (totalItems <= 0) return null

  const firstRow = start + 1
  const lastRow = Math.min(end, totalItems)

  return (
    <div className="pagination">
      <p className="pagination-summary">
        Showing {firstRow}–{lastRow} of {totalItems} {itemLabel}
      </p>
      <div className="pagination-controls">
        <label className="pagination-page-size" htmlFor={selectId}>
          <span>Rows per page</span>
          <select
            id={selectId}
            className="select pagination-select"
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="pagination-button"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <Icon name="chevron-left" size={14} />
        </button>
        <span className="pagination-page">
          Page {page} of {pageCount}
        </span>
        <button
          type="button"
          className="pagination-button"
          aria-label="Next page"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          <Icon name="chevron-right" size={14} />
        </button>
      </div>
    </div>
  )
}
