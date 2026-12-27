import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <h1 className="font-heading text-3xl font-bold text-zinc-900">Page Not Found</h1>
      <p className="mt-2 text-sm text-zinc-600">
        The page or item you are looking for does not exist.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800"
      >
        Back to Shop
      </Link>
    </div>
  );
}
