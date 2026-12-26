"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ClipboardList,
  FolderTree,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/shop/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { adminFetch } from "@/lib/auth/client-csrf";
import { getPublicEnv } from "@/lib/public-env";

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  {
    href: "/admin/categories",
    label: "Categories",
    icon: FolderTree,
    exact: false,
  },
  { href: "/admin/products", label: "Products", icon: Package, exact: false },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList, exact: false },
] as const;

interface AdminSidebarShellProps {
  adminEmail: string;
  children: ReactNode;
}

export function AdminSidebarShell({ adminEmail, children }: AdminSidebarShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { NEXT_PUBLIC_SHOP_NAME } = getPublicEnv();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  function isActiveRoute(href: string, exact: boolean): boolean {
    if (exact) {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  async function handleLogout(): Promise<void> {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);
    try {
      await adminFetch("/api/admin/auth/logout", {
        method: "POST",
      });
      toast.success("Signed out");
      router.replace("/admin/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  const sidebarNavContent = (
    <div className="flex h-full flex-col justify-between gap-6 p-4">
      <div className="space-y-6">
        <Link
          href="/admin"
          className="flex items-center gap-2.5 rounded-lg px-2 py-1 font-heading text-base font-semibold text-foreground"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <ShieldCheck className="size-4" aria-hidden="true" />
          </span>
          <span className="truncate">{NEXT_PUBLIC_SHOP_NAME}</span>
        </Link>

        <nav aria-label="Admin sidebar navigation" className="space-y-1">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActiveRoute(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3">
        <Separator />
        <div className="rounded-xl border border-border/70 bg-muted/40 px-3 py-2.5">
          <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Signed in as
          </p>
          <p className="truncate text-xs font-medium text-foreground">{adminEmail}</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/" />}
            className="w-full justify-start gap-2"
          >
            <Store className="size-4" aria-hidden="true" />
            <span>View Storefront</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="w-full justify-start gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            {isLoggingOut ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="size-4" aria-hidden="true" />
            )}
            <span>{isLoggingOut ? "Signing Out..." : "Logout"}</span>
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card md:sticky md:top-0 md:flex md:h-screen md:flex-col">
        {sidebarNavContent}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <Sheet>
              <SheetTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="md:hidden"
                    aria-label="Open admin menu"
                  />
                }
              >
                <Menu className="size-5" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Admin Navigation</SheetTitle>
                </SheetHeader>
                <div className="flex h-full flex-col justify-between gap-6 p-4">
                  <div className="space-y-6">
                    <div className="flex items-center gap-2.5 px-2 py-1 font-heading text-base font-semibold text-foreground">
                      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                        <ShieldCheck className="size-4" aria-hidden="true" />
                      </span>
                      <span>{NEXT_PUBLIC_SHOP_NAME}</span>
                    </div>

                    <nav aria-label="Mobile admin navigation" className="space-y-1">
                      {ADMIN_NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const active = isActiveRoute(item.href, item.exact);
                        return (
                          <SheetClose
                            key={item.href}
                            render={
                              <Link
                                href={item.href}
                                aria-current={active ? "page" : undefined}
                                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                                  active
                                    ? "bg-primary text-primary-foreground"
                                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                }`}
                              />
                            }
                          >
                            <Icon className="size-4 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                          </SheetClose>
                        );
                      })}
                    </nav>
                  </div>

                  <div className="space-y-3">
                    <Separator />
                    <p className="truncate px-1 text-xs text-muted-foreground">
                      {adminEmail}
                    </p>
                    <SheetClose
                      render={
                        <Button
                          variant="outline"
                          size="sm"
                          render={<Link href="/" />}
                          className="w-full justify-start gap-2"
                        />
                      }
                    >
                      <Store className="size-4" aria-hidden="true" />
                      <span>View Storefront</span>
                    </SheetClose>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isLoggingOut}
                      onClick={handleLogout}
                      className="w-full justify-start gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      <span>Logout</span>
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <span className="font-heading text-sm font-semibold text-foreground md:hidden">
              Admin Console
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoggingOut}
              onClick={handleLogout}
              className="gap-1.5 md:hidden"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>Logout</span>
            </Button>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
