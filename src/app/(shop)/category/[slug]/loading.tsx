import { Skeleton } from "@/components/ui/skeleton";

export function CategoryPageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="space-y-4">
        <Skeleton className="h-4 w-36" />
        <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="mt-3 h-4 w-full max-w-xl" />
        </div>
      </div>

      <Skeleton className="h-16 w-full rounded-2xl" />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-2xl border border-border/80 bg-card"
          >
            <Skeleton className="aspect-square w-full rounded-none" />
            <div className="space-y-3 p-4">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-3.5 w-full" />
              <div className="flex items-center justify-between pt-1">
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-8 w-20 rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default CategoryPageSkeleton;
