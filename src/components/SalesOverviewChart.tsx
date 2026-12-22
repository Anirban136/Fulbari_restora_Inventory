"use client"

import { useState } from "react"
import { TrendingUp } from "lucide-react"

export type SalesPoint = {
  label: string
  total: number
  cash: number
  online: number
}

export function SalesOverviewChart({ data }: { data: SalesPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  const width = 640
  const height = 220
  const padLeft = 44
  const padRight = 18
  const padTop = 24
  const padBottom = 32

  const chartW = width - padLeft - padRight
  const chartH = height - padTop - padBottom

  const maxVal = Math.max(...data.map((d) => d.total), 100)
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxVal * t))

  const points = data.map((d, idx) => {
    const x =
      data.length > 1
        ? padLeft + (idx / (data.length - 1)) * chartW
        : padLeft + chartW / 2
    const y = padTop + chartH - (d.total / maxVal) * chartH
    return { x, y, ...d }
  })

  // Smooth cubic bezier path
  const linePath = points
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`
      const prev = points[i - 1]
      const cx1 = prev.x + (p.x - prev.x) * 0.45
      const cx2 = p.x - (p.x - prev.x) * 0.45
      return `C ${cx1} ${prev.y}, ${cx2} ${p.y}, ${p.x} ${p.y}`
    })
    .join(" ")

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${
          padTop + chartH
        } L ${points[0].x} ${padTop + chartH} Z`
      : ""

  const activePoint =
    hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1]

  const weekTotal = data.reduce((s, d) => s + d.total, 0)

  return (
    <div className="bg-card border border-border rounded-2xl p-6 shadow-xs flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">
              Sales Overview
            </h3>
            <p className="text-xs text-muted-foreground">
              7-day revenue trend · Total ₹
              {weekTotal.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activePoint && (
            <div className="px-3 py-1.5 rounded-lg bg-violet-50 dark:bg-violet-500/15 border border-violet-200/70 dark:border-violet-500/25 text-xs font-semibold text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>
                {activePoint.label}: ₹
                {activePoint.total.toLocaleString("en-IN", {
                  maximumFractionDigits: 0,
                })}
              </span>
            </div>
          )}
          <span className="px-2.5 py-1 rounded-lg bg-muted text-xs font-medium text-muted-foreground">
            Last 7 Days
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[210px] select-none overflow-visible"
        >
          <defs>
            <linearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines */}
          {yTicks.map((val, i) => {
            const y = padTop + chartH - (val / maxVal) * chartH
            const label =
              val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : `${val}`
            return (
              <g key={i}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-border"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-muted-foreground text-[10px] font-medium"
                >
                  {label}
                </text>
              </g>
            )
          })}

          {/* Area Fill */}
          {areaPath && <path d={areaPath} fill="url(#salesAreaGrad)" />}

          {/* Line */}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#7C3AED"
              strokeWidth="2.25"
              strokeLinecap="round"
            />
          )}

          {/* Data Points & X-axis labels */}
          {points.map((p, idx) => {
            const isHovered = hoveredIdx === idx
            return (
              <g
                key={p.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? 5 : 3.5}
                  className="fill-card stroke-violet-600 transition-all"
                  strokeWidth={isHovered ? 2.5 : 2}
                />
                <text
                  x={p.x}
                  y={height - 6}
                  textAnchor="middle"
                  className={`text-[10px] font-medium ${
                    isHovered ? "fill-primary font-semibold" : "fill-muted-foreground"
                  }`}
                >
                  {p.label}
                </text>
                {/* Invisible wider hit area */}
                <rect
                  x={p.x - 24}
                  y={padTop}
                  width={48}
                  height={chartH + 20}
                  fill="transparent"
                />
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

