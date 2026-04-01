import { Skeleton } from "@/components/ui/skeleton";

const DashboardSkeleton = () => (
  <div className="min-h-screen bg-background">
    {/* Header skeleton */}
    <header className="sticky top-0 z-20 border-b border-border bg-card">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <Skeleton className="h-6 w-28" />
        <div className="flex items-center gap-4">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
    </header>

    <main className="max-w-5xl mx-auto px-4 py-12 space-y-12">
      {/* Hero skeleton */}
      <div className="text-center space-y-4">
        <Skeleton className="h-10 w-72 mx-auto" />
        <Skeleton className="h-4 w-96 mx-auto" />
        <Skeleton className="h-6 w-40 mx-auto" />
      </div>

      {/* Tokens skeleton */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-secondary/50">
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="p-6 space-y-2">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full rounded-md" />
          ))}
        </div>
      </div>

      {/* Pricing skeleton */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-secondary/50">
          <Skeleton className="h-4 w-36" />
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-72 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    </main>
  </div>
);

export default DashboardSkeleton;
