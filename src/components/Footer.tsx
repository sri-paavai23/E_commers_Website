import Link from "next/link";

export function Footer({ shopName }: { shopName: string }) {
  return (
    <footer className="mt-auto border-t border-stone-200/80 bg-white/80">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-7 text-xs text-stone-500 sm:flex-row sm:px-6 sm:text-sm">
        <p className="text-center sm:text-left">
          &copy; {new Date().getFullYear()}{" "}
          <span className="font-medium text-zinc-800">{shopName}</span> &middot; Simple
          ordering, pay on delivery or pickup.
        </p>
        <div className="flex items-center gap-5 font-medium">
          <Link href="/" className="transition-colors hover:text-emerald-900">
            Shop
          </Link>
          <Link href="/cart" className="transition-colors hover:text-emerald-900">
            Cart
          </Link>
          <Link href="/admin" className="transition-colors hover:text-emerald-900">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
