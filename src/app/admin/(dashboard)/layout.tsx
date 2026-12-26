import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { AdminSidebarShell } from "@/components/admin/AdminSidebarShell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdminPageSession } from "@/lib/auth/guard";

interface AdminDashboardLayoutProps {
  children: ReactNode;
}

async function AuthenticatedAdminShell({ children }: AdminDashboardLayoutProps) {
  await connection();
  const session = await requireAdminPageSession();
  return <AdminSidebarShell adminEmail={session.email}>{children}</AdminSidebarShell>;
}

export default function AdminDashboardLayout({ children }: AdminDashboardLayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen">
          <Skeleton className="hidden h-screen w-64 rounded-none md:block" />
          <div className="flex-1 space-y-6 p-6">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        </div>
      }
    >
      <AuthenticatedAdminShell>{children}</AuthenticatedAdminShell>
    </Suspense>
  );
}
