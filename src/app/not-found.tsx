import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RootNotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-4 py-20 text-center">
      <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Compass className="size-7" aria-hidden="true" />
      </span>
      <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground">
        Page Not Found
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        The page you are looking for does not exist or has been moved.
      </p>
      <Button render={<Link href="/" />} className="mt-6 rounded-full px-6">
        Back to Storefront
      </Button>
    </div>
  );
}
