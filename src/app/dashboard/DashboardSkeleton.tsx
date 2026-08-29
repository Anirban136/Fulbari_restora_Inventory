export function DashboardSkeleton() {
  return (
    <div className="space-y-10 relative z-10 animate-pulse">
      
      {/* Alerts Skeleton */}
      <div className="h-16 w-full bg-muted/20 rounded-2xl"></div>

      {/* Main Executive Panel Skeleton */}
      <div className="space-y-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* Hero Card Skeleton */}
          <div className="md:col-span-7">
            <div className="h-64 w-full bg-muted/20 rounded-[3rem]"></div>
          </div>
          
          {/* Quick Stats Skeleton */}
          <div className="md:col-span-5 grid grid-cols-2 gap-4 sm:gap-6">
             <div className="h-40 bg-muted/20 rounded-[2.5rem]"></div>
             <div className="h-40 bg-muted/20 rounded-[2.5rem]"></div>
             <div className="h-40 bg-muted/20 rounded-[2.5rem]"></div>
             <div className="h-40 bg-muted/20 rounded-[2.5rem]"></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 relative z-10">
        
        {/* Category Performance Skeleton */}
        <div className="h-96 w-full bg-muted/20 rounded-[3rem]"></div>

        {/* Product Performance Board Skeleton */}
        <div className="h-96 w-full bg-muted/20 rounded-[3rem]"></div>

        {/* Local Outlet Stock View Skeleton */}
        <div className="lg:col-span-2">
           <div className="h-80 w-full bg-muted/20 rounded-[3rem]"></div>
        </div>
      </div>

      {/* Real-time Activity Stream Skeleton */}
      <div className="h-64 w-full bg-muted/20 rounded-[3rem]"></div>

    </div>
  )
}
