import { Skeleton } from "@/components/ui/skeleton";

export function OrderSuccessSkeleton() {
  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12 sm:px-6">
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}

export default OrderSuccessSkeleton;
