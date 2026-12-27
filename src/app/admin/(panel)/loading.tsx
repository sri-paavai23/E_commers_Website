export default function AdminLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="h-7 w-36 animate-pulse rounded-lg bg-zinc-200" />
        <div className="h-4 w-64 animate-pulse rounded bg-zinc-200" />
      </div>
      <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-14 animate-pulse rounded-xl bg-zinc-100" />
        ))}
      </div>
    </div>
  );
}
