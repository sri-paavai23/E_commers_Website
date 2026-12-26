"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface HeroSectionProps {
  shopName: string;
}

export function HeroSection({ shopName }: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-card via-card to-accent/35 px-6 py-12 shadow-sm sm:px-12 sm:py-16 lg:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-primary/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full bg-accent/40 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative max-w-2xl space-y-6"
      >
        <Badge
          variant="secondary"
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium"
        >
          <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
          <span>Curated Single-Shop Collection</span>
        </Badge>

        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
          Thoughtful objects for everyday life at {shopName}.
        </h1>

        <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Explore handcrafted essentials across carry, workspace, home, and audio. No
          account required—add items to your cart and order in under a minute.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button
            size="lg"
            render={<Link href="/#categories" />}
            className="gap-2 rounded-full px-6"
          >
            <span>Shop Categories</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
          <Button
            size="lg"
            variant="outline"
            render={<Link href="/#featured" />}
            className="rounded-full px-6"
          >
            Featured Picks
          </Button>
        </div>
      </motion.div>
    </section>
  );
}
