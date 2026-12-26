import Link from "next/link";

export function Footer({ shopName }: { shopName: string }) {
  return (
    <footer className="mt-auto border-t border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-zinc-500 sm:flex-row sm:px-6">
        <p>
          &copy; {new Date().getFullYear()} {shopName}. Pay on delivery or store pickup.
        </p>
        <div className="flex items-center gap-4">
          <Link href="/" className="hover:text-zinc-900">
            Home
          </Link>
          <Link href="/cart" className="hover:text-zinc-900">
            Cart
          </Link>
          <Link href="/admin" className="hover:text-zinc-900">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
