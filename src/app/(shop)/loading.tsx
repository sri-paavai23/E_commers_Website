export default function ShopHomeLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-6 sm:px-6 sm:py-10">
      <div className="space-y-4">
        <div className="h-7 w-32 animate-pulse rounded-lg bg-zinc-200" />
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-xs"
            >
              <div className="aspect-square w-full animate-pulse bg-zinc-200" />
              <div className="p-3 sm:p-3.5">
                <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-200" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="h-6 w-36 animate-pulse rounded-lg bg-zinc-200" />
        <div className="flex gap-3.5 overflow-hidden">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="w-44 shrink-0 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-xs sm:w-48"
            >
              <div className="aspect-square w-full animate-pulse bg-zinc-200" />
              <div className="space-y-2 p-3">
                <div className="h-4 w-4/5 animate-pulse rounded bg-zinc-200" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-zinc-200" />
                <div className="h-7 w-full animate-pulse rounded-xl bg-zinc-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
