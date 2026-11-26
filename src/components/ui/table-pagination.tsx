"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface TablePaginationProps {
  totalItems: number
  currentPage: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange?: (size: number) => void
  pageSizeOptions?: number[]
}

function getPageNumbers(current: number, total: number): (number | "...")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages: (number | "...")[] = [1]
  if (current > 3) pages.push("...")
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let p = start; p <= end; p++) pages.push(p)
  if (current < total - 2) pages.push("...")
  pages.push(total)
  return pages
}

export function TablePagination({
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 15, 25, 50],
}: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(Math.max(1, currentPage), totalPages)
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1
  const endIdx = Math.min(totalItems, safePage * pageSize)

  if (totalItems === 0) return null

  const pages = getPageNumbers(safePage, totalPages)

  return (
    <div className="px-4 sm:px-5 py-3.5 border-t border-slate-200 dark:border-violet-500/20 bg-slate-50/70 dark:bg-[#170D30]/70 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
      <div className="text-muted-foreground">
        Showing{" "}
        <strong className="text-foreground font-semibold">
          {startIdx}–{endIdx}
        </strong>{" "}
        of <strong className="text-foreground font-semibold">{totalItems}</strong> items
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(safePage - 1)}
            disabled={safePage <= 1}
            className="w-7 h-7 rounded-lg border border-slate-200 dark:border-violet-500/25 bg-card text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-violet-500/15 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-colors"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {pages.map((p, idx) =>
            p === "..." ? (
              <span
                key={`dots-${idx}`}
                className="px-1.5 text-muted-foreground select-none"
              >
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                className={cn(
                  "min-w-7 h-7 px-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center",
                  p === safePage
                    ? "bg-[#5B21B6] text-white dark:bg-[#7C3AED] shadow-xs"
                    : "border border-slate-200 dark:border-violet-500/20 bg-card text-foreground hover:bg-slate-100 dark:hover:bg-violet-500/15"
                )}
              >
                {p}
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => onPageChange(safePage + 1)}
            disabled={safePage >= totalPages}
            className="w-7 h-7 rounded-lg border border-slate-200 dark:border-violet-500/25 bg-card text-muted-foreground hover:text-foreground hover:bg-slate-100 dark:hover:bg-violet-500/15 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-colors"
            aria-label="Next page"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {onPageSizeChange && (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value))
                onPageChange(1)
              }}
              className="h-7 px-2 rounded-lg bg-card border border-slate-200 dark:border-violet-500/25 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 cursor-pointer"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  )
}
