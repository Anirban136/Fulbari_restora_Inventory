export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-card border border-border rounded-xl p-6 h-72" />
        <div className="lg:col-span-5 bg-card border border-border rounded-xl p-6 h-72" />
      </div>

      <div className="bg-card border border-border rounded-xl p-6 h-64" />
    </div>
  )
}
