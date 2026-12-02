import { useState } from 'react'

export const DEFAULT_PAGE_SIZE = 5
export const PAGE_SIZE_OPTIONS = [5, 10, 20, 50] as const

export function usePagination(totalItems: number) {
  const [page, setPageState] = useState(1)
  const [pageSize, setPageSizeState] = useState<number>(DEFAULT_PAGE_SIZE)
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize))
  const currentPage = Math.min(page, pageCount)
  const start = (currentPage - 1) * pageSize
  const end = start + pageSize

  const setPage = (nextPage: number) => {
    setPageState(Math.min(Math.max(nextPage, 1), pageCount))
  }

  const setPageSize = (nextPageSize: number) => {
    setPageSizeState(nextPageSize)
    setPageState(1)
  }

  return {
    page: currentPage,
    pageCount,
    pageSize,
    start,
    end,
    setPage,
    setPageSize,
    isVisible: (index: number) => index >= start && index < end,
  }
}
