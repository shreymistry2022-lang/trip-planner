"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Compass,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Map,
  Wallet,
  Users,
  Luggage,
  CalendarDays,
  HardDriveDownload,
  Palette,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { seedDemoTripInStore } from "@/lib/local-store";
import { COLOR_THEMES } from "@/lib/themes";
import { useColorTheme } from "@/components/ui/theme-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";

const FEATURES = [
  {
    icon: <Map className="h-5 w-5" />,
    title: "12-Tab Trip Workspace",
    desc: "Manage destinations, travellers, budgets, expenses, bookings, itineraries, packing, checklists, and notes in one place.",
  },
  {
    icon: <Users className="h-5 w-5" />,
    title: "Group Expense Splitter",
    desc: "Split shared costs equally, by custom amounts, percentages, or weights — with automatic minimal settlement transfers.",
  },
  {
    icon: <Wallet className="h-5 w-5" />,
    title: "Monthly & Trip Budgets",
    desc: "Keep your personal monthly travel budget separate from trip targets, partial payments, and multi-currency expenses.",
  },
  {
    icon: <Luggage className="h-5 w-5" />,
    title: "Packing & Where's My Item?",
    desc: "Assign items to travellers and unlimited bags, track packing progress, and locate any item in seconds.",
  },
  {
    icon: <CalendarDays className="h-5 w-5" />,
    title: "Unified Travel Calendar",
    desc: "View trip dates, flights, hotel check-ins, itinerary activities, and checklist deadlines on one calendar.",
  },
  {
    icon: <HardDriveDownload className="h-5 w-5" />,
    title: "Online + Offline HTML (.zip)",
    desc: "Use online in any browser with local storage, or download the standalone Offline HTML edition for flights & remote travel.",
  },
];

export default function DemoShowcasePage() {
  const router = useRouter();
  const { theme, setThemeId } = useColorTheme();
  const [buyModalOpen, setBuyModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState("All-in-One Trip Planner");

  const checkoutUrl = process.env.NEXT_PUBLIC_CHECKOUT_URL;

  function launchInteractiveDemo() {
    seedDemoTripInStore();
    router.push("/dashboard");
  }

  function handleBuy(planName: string) {
    if (checkoutUrl) {
      window.open(checkoutUrl, "_blank", "noopener,noreferrer");
      return;
    }
    setSelectedPlan(planName);
    setBuyModalOpen(true);
  }

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary">
      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-border-subtle bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-primary text-white">
              <Compass className="h-5 w-5" />
            </span>
            <span className="font-editorial text-xl text-text-primary">
              Trip Planner
            </span>
            <Badge variant="teal">Live Demo</Badge>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 rounded-xl border border-border-subtle bg-bg-primary px-2.5 py-1.5">
              {COLOR_THEMES.slice(0, 5).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeId(t.id)}
                  title={t.name}
                  className={`h-3.5 w-3.5 rounded-full cursor-pointer ${
                    theme.id === t.id ? "ring-2 ring-offset-1 ring-text-primary" : "opacity-75"
                  }`}
                  style={{ backgroundColor: t.accentPrimary }}
                />
              ))}
            </div>
            <Button variant="outline" size="sm" onClick={launchInteractiveDemo}>
              <Sparkles className="h-3.5 w-3.5 text-accent-secondary" />
              Try Live Demo
            </Button>
            <Button size="sm" onClick={() => handleBuy("Complete Edition")}>
              <ShoppingBag className="h-3.5 w-3.5" />
              Buy Now
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 space-y-20">
        {/* Hero */}
        <section className="mx-auto max-w-3xl text-center space-y-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3.5 py-1 text-xs font-semibold text-accent-primary">
            <Palette className="h-3.5 w-3.5" />
            7 Color Themes • Online &amp; Offline HTML Included
          </span>
          <h1 className="font-editorial text-4xl tracking-tight text-text-primary sm:text-5xl">
            Plan every trip, budget, booking &amp; group split in one calm space.
          </h1>
          <p className="text-base leading-relaxed text-text-secondary sm:text-lg">
            Stop juggling messy spreadsheets. Trip Planner gives you a complete
            digital travel workspace — with instant browser saving, a 6-stop
            interactive tour, JSON/CSV backups, and a standalone Offline HTML
            edition.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button size="lg" onClick={launchInteractiveDemo}>
              <Sparkles className="h-4 w-4" />
              Launch Interactive Demo (With Sample Trip)
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Link href="/dashboard">
              <Button size="lg" variant="outline">
                Open Blank Planner
              </Button>
            </Link>
          </div>

          <p className="text-xs text-text-secondary">
            No sign-up or credit card required to test the full interactive demo.
          </p>
        </section>

        {/* Features Grid */}
        <section className="space-y-8">
          <div className="text-center">
            <h2 className="font-editorial text-3xl text-text-primary">
              Everything you need from idea to settlement
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              Built for solo travellers, couples, families, and friend groups.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Card key={f.title} className="border-l-4 border-l-accent-primary">
                <CardContent className="p-6 space-y-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent-primary">
                    {f.icon}
                  </div>
                  <h3 className="text-base font-semibold text-text-primary">
                    {f.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-text-secondary">
                    {f.desc}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Pricing / Buy Section */}
        <section id="pricing" className="space-y-8">
          <div className="text-center">
            <h2 className="font-editorial text-3xl text-text-primary">
              One-time purchase. Yours forever.
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              Use online or download the offline HTML package — zero recurring fees.
            </p>
          </div>

          <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
            <Card>
              <CardContent className="p-7 space-y-5 flex flex-col justify-between h-full">
                <div className="space-y-4">
                  <div>
                    <Badge variant="outline">Personal</Badge>
                    <h3 className="mt-2 text-xl font-bold text-text-primary">
                      Solo &amp; Couple Edition
                    </h3>
                    <p className="mt-1 text-sm text-text-secondary">
                      Complete digital planner for personal &amp; couple travel.
                    </p>
                  </div>
                  <p className="text-3xl font-bold text-text-primary">
                    $19{" "}
                    <span className="text-sm font-normal text-text-secondary">
                      one-time
                    </span>
                  </p>
                  <ul className="space-y-2 text-sm text-text-secondary">
                    {[
                      "Unlimited trips, destinations & itineraries",
                      "Monthly & trip budget tracking",
                      "7 live color combination themes",
                      "Standalone Offline HTML (.zip)",
                      "JSON backup/restore & CSV exports",
                    ].map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2E7D5B]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => handleBuy("Solo & Couple Edition ($19)")}
                >
                  Get Solo &amp; Couple Edition
                </Button>
              </CardContent>
            </Card>

            <Card className="border-2 border-accent-primary shadow-md">
              <CardContent className="p-7 space-y-5 flex flex-col justify-between h-full">
                <div className="space-y-4">
                  <div>
                    <Badge variant="teal">Most Popular</Badge>
                    <h3 className="mt-2 text-xl font-bold text-text-primary">
                      All-in-One Family &amp; Group Pro
                    </h3>
                    <p className="mt-1 text-sm text-text-secondary">
                      Full platform with group splitting, multi-traveller packing &amp; lifetime updates.
                    </p>
                  </div>
                  <p className="text-3xl font-bold text-text-primary">
                    $29{" "}
                    <span className="text-sm font-normal text-text-secondary">
                      one-time
                    </span>
                  </p>
                  <ul className="space-y-2 text-sm text-text-secondary">
                    {[
                      "Everything in Solo & Couple Edition",
                      "Group Expense Splitter & minimal settlements",
                      "Multi-traveller bags & Where's My Item?",
                      "Travel Goals & Bucket List savings tracker",
                      "6-stop guided tour + future updates",
                    ].map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Button
                  className="w-full"
                  onClick={() => handleBuy("All-in-One Family & Group Pro ($29)")}
                >
                  Buy All-in-One Pro
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <Dialog
        open={buyModalOpen}
        onClose={() => setBuyModalOpen(false)}
        title={`Purchase ${selectedPlan}`}
        maxWidth="sm"
      >
        <div className="space-y-4 text-sm text-text-secondary">
          <div className="flex items-start gap-3 rounded-xl bg-accent-soft p-3.5 text-text-primary">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent-primary" />
            <div>
              <p className="font-semibold">Connect Your Checkout Link</p>
              <p className="mt-1 text-xs text-text-secondary">
                Set <code className="font-mono">NEXT_PUBLIC_CHECKOUT_URL</code>{" "}
                in your Vercel environment variables (e.g. your Gumroad, Lemon
                Squeezy, or Stripe Payment Link) so clicking Buy Now takes
                customers straight to checkout.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <a
              href="/downloads/trip-planner-offline.zip"
              download="trip-planner-offline.zip"
            >
              <Button variant="outline" size="sm">
                <HardDriveDownload className="h-4 w-4" />
                Download Offline .zip
              </Button>
            </a>
            <Button size="sm" onClick={launchInteractiveDemo}>
              Try Live Demo
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
