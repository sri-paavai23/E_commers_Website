import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminOrderNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center py-20 text-center">
      <span className="mb-4 flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <FileQuestion className="size-7" aria-hidden="true" />
      </span>
      <h1 className="font-heading text-2xl font-bold text-foreground">
        Order Not Found
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        No order exists with that identifier.
      </p>
      <Button render={<Link href="/admin/orders" />} className="mt-6 rounded-full px-6">
        Back to Orders
      </Button>
    </div>
  );
}
