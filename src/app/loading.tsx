export default function RootLoading() {
  return (
    <div className="min-h-screen bg-background p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6 animate-pulse">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-lg bg-muted" />
          <div className="h-4 w-72 rounded-md bg-muted/70" />
        </div>
        <div className="h-9 w-32 rounded-lg bg-muted" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 rounded-xl bg-card border border-border p-5" />
        ))}
      </div>
      <div className="h-80 rounded-xl bg-card border border-border p-6" />
    </div>
  )
}

