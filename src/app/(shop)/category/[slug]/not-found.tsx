import Link from "next/link";
import { FolderSearch } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CategoryNotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-24 text-center">
      <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <FolderSearch className="size-7" aria-hidden="true" />
      </span>
      <h1 className="font-heading text-2xl font-bold text-foreground">
        Category Not Found
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This category does not exist or is currently unavailable. Explore all active
        collections from our home page.
      </p>
      <Button render={<Link href="/" />} className="mt-6 rounded-full px-6">
        Back to Storefront
      </Button>
    </div>
  );
}
