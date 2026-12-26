import Link from "next/link";
import { PackageX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ProductNotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-24 text-center">
      <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <PackageX className="size-7" aria-hidden="true" />
      </span>
      <h1 className="font-heading text-2xl font-bold text-foreground">
        Product Not Found
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This product does not exist or is no longer available. Browse active collections
        on our storefront.
      </p>
      <Button render={<Link href="/" />} className="mt-6 rounded-full px-6">
        Back to Storefront
      </Button>
    </div>
  );
}
