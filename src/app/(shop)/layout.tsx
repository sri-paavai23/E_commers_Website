import type { ReactNode } from "react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getPublicConfig } from "@/lib/env";

export default function ShopLayout({ children }: { children: ReactNode }) {
  const { shopName } = getPublicConfig();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar shopName={shopName} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer shopName={shopName} />
    </div>
  );
}
