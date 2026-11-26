export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between gap-4 pb-2">
        <div className="space-y-2">
          <div className="h-7 w-44 rounded-lg bg-muted" />
          <div className="h-4 w-64 rounded-md bg-muted/70" />
        </div>
        <div className="h-9 w-32 rounded-lg bg-muted" />
      </div>

      {/* KPI Row Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="bg-card border border-border rounded-xl p-5 flex items-start gap-4"
          >
            <div className="w-11 h-11 rounded-xl bg-muted shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="h-3 w-20 rounded bg-muted" />
              <div className="h-6 w-24 rounded bg-muted" />
              <div className="h-3 w-28 rounded bg-muted/70" />
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Card Skeleton */}
      <div className="bg-card border border-border rounded-xl p-6 space-y-4">
        <div className="flex justify-between items-center">
          <div className="h-5 w-40 rounded bg-muted" />
          <div className="h-8 w-48 rounded-lg bg-muted" />
        </div>
        <div className="space-y-3 pt-2">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-12 w-full rounded-lg bg-muted/60" />
          ))}
        </div>
      </div>
    </div>
  )
}

