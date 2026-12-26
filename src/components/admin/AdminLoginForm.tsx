"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getPublicEnv } from "@/lib/public-env";
import { adminLoginSchema, type AdminLoginInput } from "@/lib/validators/auth";

interface LoginApiResponse {
  ok: boolean;
  data?: {
    authenticated: boolean;
    email: string;
  };
  error?: {
    code: string;
    message: string;
  };
}

function getSafeAdminRedirect(rawNext: string | null): string {
  if (
    rawNext &&
    rawNext.startsWith("/admin") &&
    !rawNext.startsWith("//") &&
    rawNext !== "/admin/login"
  ) {
    return rawNext;
  }
  return "/admin";
}

export function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { NEXT_PUBLIC_SHOP_NAME } = getPublicEnv();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);

  const form = useForm<AdminLoginInput>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const isBusy = form.formState.isSubmitting || isRedirecting;

  async function onSubmit(values: AdminLoginInput): Promise<void> {
    if (isRedirecting) {
      return;
    }

    setServerError(null);

    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify(values),
      });

      const payload = (await response.json()) as LoginApiResponse;

      if (!response.ok || !payload.ok) {
        const message = payload.error?.message ?? "Invalid email or password";
        setServerError(message);
        toast.error(message);
        return;
      }

      setIsRedirecting(true);
      toast.success("Signed in to admin console");
      const target = getSafeAdminRedirect(searchParams.get("next"));
      router.replace(target);
      router.refresh();
    } catch {
      const message = "Unable to sign in right now. Please try again.";
      setServerError(message);
      toast.error(message);
    }
  }

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Back to {NEXT_PUBLIC_SHOP_NAME}</span>
        </Link>
      </div>

      <Card className="border-border/80 bg-card shadow-sm">
        <CardHeader className="space-y-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <LockKeyhole className="size-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <CardTitle className="font-heading text-2xl font-bold">
              Admin Sign In
            </CardTitle>
            <CardDescription>
              Authorized store administrator access only.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="admin-email">Email</Label>
              <Input
                id="admin-email"
                type="email"
                autoComplete="email"
                placeholder="admin@example.com"
                aria-invalid={Boolean(errors.email)}
                {...register("email")}
              />
              {errors.email && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-password">Password</Label>
              <div className="relative">
                <Input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  aria-invalid={Boolean(errors.password)}
                  className="pr-10"
                  {...register("password")}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </Button>
              </div>
              {errors.password && (
                <p role="alert" className="text-xs text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={isBusy}
              className="mt-2 h-11 w-full gap-2 rounded-full font-semibold"
            >
              {isBusy ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Signing In...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
