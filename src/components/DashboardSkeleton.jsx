import Skeleton from './Skeleton';

export default function DashboardSkeleton() {
  return (
    <div className="animate-in fade-in duration-500 space-y-6">
      {/* Hero Skeleton */}
      <div className="surface-card p-8 lg:p-10 space-y-6">
        <div className="space-y-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <div className="flex gap-4">
          <Skeleton className="h-12 w-40" />
          <Skeleton className="h-12 w-40" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,0.9fr)]">
        <div className="space-y-8">
          {/* Vitals Skeleton */}
          <div className="surface-card p-6 lg:p-8 space-y-6">
            <div className="flex justify-between items-center">
              <Skeleton className="h-16 w-48" />
              <Skeleton className="h-10 w-24" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Skeleton className="h-32 rounded-2xl" />
              <Skeleton className="h-32 rounded-2xl" />
              <Skeleton className="h-32 rounded-2xl" />
            </div>
          </div>

          {/* List Skeleton */}
          <div className="surface-card p-6 lg:p-8 space-y-6">
            <Skeleton className="h-8 w-48" />
            <div className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <Skeleton className="h-64 surface-card" />
          <Skeleton className="h-48 surface-card" />
        </div>
      </div>
    </div>
  );
}
