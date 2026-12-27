export default function CategoryLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
      <div className="space-y-3 border-b border-zinc-200 pb-5">
        <div className="h-4 w-32 animate-pulse rounded bg-zinc-200" />
        <div className="h-8 w-56 animate-pulse rounded-lg bg-zinc-200" />
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-xs"
          >
            <div className="aspect-square w-full animate-pulse bg-zinc-200" />
            <div className="space-y-2.5 p-3.5 sm:p-4">
              <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-200" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-zinc-200" />
              <div className="h-9 w-full animate-pulse rounded-xl bg-zinc-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
