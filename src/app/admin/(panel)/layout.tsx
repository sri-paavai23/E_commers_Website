import Link from "next/link";
import type { ReactNode } from "react";
import { logoutAdminAction } from "@/app/admin/login/actions";
import { requireAdmin } from "@/lib/supabase/auth";

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/admin"
              className="font-heading text-lg font-bold text-zinc-900"
            >
              Store Admin
            </Link>
            <nav className="flex items-center gap-3 text-sm font-medium text-zinc-700">
              <Link href="/admin" className="hover:text-emerald-700">
                Orders
              </Link>
              <Link href="/admin/categories" className="hover:text-emerald-700">
                Categories
              </Link>
              <Link href="/admin/products" className="hover:text-emerald-700">
                Products
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <span className="hidden text-zinc-500 sm:inline">{admin.email}</span>
            <Link
              href="/"
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-zinc-700 hover:bg-zinc-50"
            >
              View Shop
            </Link>
            <form action={logoutAdminAction}>
              <button
                type="submit"
                className="rounded-lg bg-zinc-900 px-3 py-1.5 font-medium text-white hover:bg-zinc-800"
              >
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}
