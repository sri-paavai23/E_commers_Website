export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="aspect-square w-full animate-pulse rounded-2xl bg-zinc-200" />
        <div className="flex flex-col justify-center space-y-4">
          <div className="h-4 w-28 animate-pulse rounded bg-zinc-200" />
          <div className="h-8 w-3/4 animate-pulse rounded-lg bg-zinc-200" />
          <div className="h-7 w-32 animate-pulse rounded bg-zinc-200" />
          <div className="space-y-2">
            <div className="h-4 w-full animate-pulse rounded bg-zinc-200" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-zinc-200" />
          </div>
          <div className="h-10 w-48 animate-pulse rounded-xl bg-zinc-200" />
        </div>
      </div>
    </div>
  );
}
