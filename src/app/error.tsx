"use client";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <h1 className="font-heading text-2xl font-bold text-zinc-900">
        Something went wrong
      </h1>
      <p className="mt-2 text-sm text-zinc-600">
        {error.message || "Unexpected error while loading this page."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800"
      >
        Try Again
      </button>
    </div>
  );
}
