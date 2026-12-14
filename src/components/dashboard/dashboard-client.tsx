"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Receipt,
  MapPin,
  Users,
  Wallet,
  Plane,
  Train,
  Car,
  Hotel,
  Compass,
  SlidersHorizontal,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  CreditCard,
  Clock,
  Luggage,
  Globe,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  differenceInDays,
  format,
  parseISO,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  addMonths,
  subMonths,
} from "date-fns";
import { formatCurrency } from "@/lib/utils";
import {
  calculateMonthlyBudgetSummary,
  calculateCostPerTraveller,
  roundCurrency,
} from "@/lib/finance";
import { updateStore, seedDemoTripInStore } from "@/lib/local-store";
import { useColorTheme } from "@/components/ui/theme-provider";
import type {
  Trip,
  TripDestination,
  TravellerProfile,
  MonthlyTravelBudget,
  Expense,
  ExpenseShare,
  Booking,
  PackingItem,
  TravelGoal,
  ActivityLog,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { Dialog } from "@/components/ui/dialog";

interface DashboardProps {
  userId: string;
  firstName: string;
  currency: string;
  trips: Trip[];
  destinations: TripDestination[];
  travellers: TravellerProfile[];
  monthlyBudgets: MonthlyTravelBudget[];
  expenses: Expense[];
  expenseShares: ExpenseShare[];
  bookings: Booking[];
  packingItems: PackingItem[];
  goals: TravelGoal[];
  activityLogs: ActivityLog[];
  initialHiddenWidgets: string[];
}

const WIDGET_LABELS: Record<string, string> = {
  featuredTrips: "Featured Trips Showcase",
  analyticsGrid: "Budget, Charts & Packing Analytics",
  recentBookings: "Bookings & Spender Distribution",
  rightPanel: "Wallet, Destinations, Calendar & Transport",
};

const TRIP_CARD_GRADIENTS = [
  "linear-gradient(135deg, #1E4E68 0%, #3A8698 100%)",
  "linear-gradient(135deg, #8B4535 0%, #D17A58 100%)",
  "linear-gradient(135deg, #3D3B7A 0%, #6B5B95 100%)",
];

export function DashboardClient({
  firstName,
  currency,
  trips,
  destinations,
  travellers,
  monthlyBudgets,
  expenses,
  expenseShares,
  bookings,
  packingItems,
  goals,
  initialHiddenWidgets,
}: DashboardProps) {
  const router = useRouter();
  const { theme } = useColorTheme();
  const now = new Date();

  const [tripTab, setTripTab] = useState<
    "all" | "upcoming" | "planning" | "completed"
  >("all");
  const [calMonth, setCalMonth] = useState(new Date());
  const [hiddenWidgets, setHiddenWidgets] =
    useState<string[]>(initialHiddenWidgets);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const chartColors = [
    theme.accentPrimary,
    theme.accentSecondary,
    "#3B82F6",
    "#10B981",
    "#F59E0B",
    "#8B5CF6",
  ];

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  }, []);

  const activeTrips = useMemo(
    () => trips.filter((t) => !t.archived_at),
    [trips]
  );

  const filteredTrips = useMemo(() => {
    if (tripTab === "all") return activeTrips;
    return activeTrips.filter((t) => t.status === tripTab);
  }, [activeTrips, tripTab]);

  const nextUpcomingTrip = useMemo(
    () =>
      activeTrips
        .filter(
          (t) =>
            (t.status === "upcoming" || t.status === "planning") &&
            t.start_date >= format(now, "yyyy-MM-dd")
        )
        .sort((a, b) => a.start_date.localeCompare(b.start_date))[0],
    [activeTrips, now]
  );

  const validExpenses = useMemo(
    () =>
      expenses.filter(
        (e) =>
          !e.is_deleted &&
          e.payment_status !== "cancelled" &&
          e.payment_status !== "refunded"
      ),
    [expenses]
  );

  const totalTravelSpending = roundCurrency(
    validExpenses.reduce((sum, e) => sum + e.base_amount, 0)
  );
  const totalEstimatedBudget = roundCurrency(
    activeTrips.reduce((sum, t) => sum + (t.estimated_budget || 0), 0)
  );
  const totalTravellersCount =
    activeTrips.reduce((s, t) => s + (t.traveller_count || 1), 0) || 1;
  const avgPerTraveller = calculateCostPerTraveller(
    totalTravelSpending,
    totalTravellersCount
  );

  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;
  const currentMonthBudgetRow = monthlyBudgets.find(
    (b) => b.budget_year === curYear && b.budget_month === curMonth
  );
  const monthExpenses = validExpenses.filter((e) => {
    const [ey, em] = e.expense_date.split("-").map(Number);
    return ey === curYear && em === curMonth;
  });

  const monthSummary = calculateMonthlyBudgetSummary({
    plannedBudget: currentMonthBudgetRow?.planned_amount ?? 0,
    expenses: monthExpenses,
    committedBookings: bookings,
  });

  // Top Expense Categories for Donut & Ranked List
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of validExpenses) {
      map.set(
        e.category_name,
        roundCurrency((map.get(e.category_name) ?? 0) + e.base_amount)
      );
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [validExpenses]);

  // Budget vs Actual per trip for BarChart
  const budgetVsActualData = useMemo(() => {
    return activeTrips.slice(0, 5).map((t) => {
      const actual = roundCurrency(
        validExpenses
          .filter((e) => e.trip_id === t.id)
          .reduce((s, e) => s + e.base_amount, 0)
      );
      return {
        name: t.name.length > 14 ? `${t.name.slice(0, 14)}…` : t.name,
        Budget: t.estimated_budget,
        Actual: actual,
      };
    });
  }, [activeTrips, validExpenses]);

  // Spender distribution across travellers
  const spenderRows = useMemo(() => {
    const validIds = new Set(validExpenses.map((e) => e.id));
    return travellers
      .map((t) => {
        const paid = roundCurrency(
          validExpenses
            .filter((e) => e.paid_by_traveller_id === t.id)
            .reduce((s, e) => s + e.base_amount, 0)
        );
        const share = roundCurrency(
          expenseShares
            .filter(
              (sh) =>
                validIds.has(sh.expense_id) &&
                sh.traveller_id === t.id &&
                sh.is_included
            )
            .reduce((s, sh) => s + sh.share_amount, 0)
        );
        return {
          id: t.id,
          name: t.name,
          paid,
          share,
          net: roundCurrency(paid - share),
        };
      })
      .filter((r) => r.paid > 0 || r.share > 0);
  }, [travellers, validExpenses, expenseShares]);

  // Packing progress per traveller
  const packingByTraveller = useMemo(() => {
    const map = new Map<string, { name: string; total: number; packed: number }>();
    for (const item of packingItems) {
      const key = item.traveller_id || "unassigned";
      const tName =
        travellers.find((t) => t.id === item.traveller_id)?.name || "Shared";
      const cur = map.get(key) || { name: tName, total: 0, packed: 0 };
      cur.total += 1;
      if (item.is_packed) cur.packed += 1;
      map.set(key, cur);
    }
    return Array.from(map.values());
  }, [packingItems, travellers]);

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(calMonth));
    const end = endOfWeek(endOfMonth(calMonth));
    return eachDayOfInterval({ start, end });
  }, [calMonth]);

  const tripDateSet = useMemo(() => {
    const set = new Set<string>();
    for (const t of activeTrips) {
      set.add(t.start_date);
      set.add(t.end_date);
    }
    return set;
  }, [activeTrips]);

  function toggleWidget(key: string) {
    const next = hiddenWidgets.includes(key)
      ? hiddenWidgets.filter((w) => w !== key)
      : [...hiddenWidgets, key];
    setHiddenWidgets(next);
    updateStore((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        dashboard_layout: { hiddenWidgets: next },
      },
    }));
  }

  const isVisible = (key: string) => !hiddenWidgets.includes(key);

  return (
    <div className="flex flex-col xl:flex-row gap-6 items-start">
      {/* CENTER WORKSPACE */}
      <div className="flex-1 min-w-0 w-full space-y-6">
        {/* Hero Greeting Banner with Next Trip Countdown */}
        <div
          data-tour="overview-hero"
          className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-editorial text-2xl sm:text-3xl tracking-tight text-text-primary">
                {greeting}, {firstName}
              </h1>
              {nextUpcomingTrip && (
                <Badge variant="teal">
                  <Clock className="h-3 w-3" />
                  {Math.max(
                    0,
                    differenceInDays(parseISO(nextUpcomingTrip.start_date), now)
                  )}{" "}
                  days to {nextUpcomingTrip.main_destination}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-text-secondary">
              Your all-in-one travel command center — budgets, bookings, packing, and itineraries.{" "}
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("tp-open-tour"))}
                className="font-semibold text-accent-primary hover:underline cursor-pointer"
              >
                Take a two-minute tour · six short stops that show where everything lives →
              </button>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                seedDemoTripInStore();
                window.location.reload();
              }}
            >
              <Sparkles className="h-3.5 w-3.5 text-accent-secondary" />
              Load Demo Data
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCustomizeOpen(true)}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Customize
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => router.push("/budgets?newExpense=1")}
            >
              <Receipt className="h-4 w-4" />
              Add Expense
            </Button>
            <Button size="sm" onClick={() => router.push("/trips?new=1")}>
              <Plus className="h-4 w-4" />
              Plan a Trip
            </Button>
          </div>
        </div>

        {/* Empty State */}
        {activeTrips.length === 0 && validExpenses.length === 0 && (
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title="Start planning your next adventure"
            description="No sign-in required — everything saves locally in your browser. Create a trip or load sample demo data to see the full visual dashboard."
            actionLabel="Plan Your First Trip"
            onAction={() => router.push("/trips?new=1")}
            secondaryAction={
              <Button
                variant="secondary"
                onClick={() => {
                  seedDemoTripInStore();
                  window.location.reload();
                }}
              >
                <Sparkles className="h-4 w-4" />
                Load Sample Demo Data
              </Button>
            }
          />
        )}

        {/* Featured Trips Showcase */}
        {isVisible("featuredTrips") && activeTrips.length > 0 && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-5 border-b border-border-subtle">
                {(
                  [
                    ["all", "All Trips"],
                    ["upcoming", "Upcoming"],
                    ["planning", "Planning"],
                    ["completed", "Completed"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTripTab(id)}
                    className={`pb-2 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                      tripTab === id
                        ? "border-accent-primary text-text-primary font-semibold"
                        : "border-transparent text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <Link
                href="/trips"
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent-primary hover:underline"
              >
                See all ({activeTrips.length})
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTrips.slice(0, 3).map((trip, idx) => {
                const spent = roundCurrency(
                  validExpenses
                    .filter((e) => e.trip_id === trip.id)
                    .reduce((s, e) => s + e.base_amount, 0)
                );
                const daysAway = differenceInDays(
                  parseISO(trip.start_date),
                  now
                );
                return (
                  <Link
                    key={trip.id}
                    href={`/trips/${trip.id}`}
                    className="group relative h-48 overflow-hidden rounded-2xl border border-border-subtle shadow-sm transition-transform hover:-translate-y-0.5"
                    style={{
                      background:
                        TRIP_CARD_GRADIENTS[idx % TRIP_CARD_GRADIENTS.length],
                    }}
                  >
                    {trip.cover_image_url && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={trip.cover_image_url}
                        alt={trip.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 flex flex-col justify-between text-white">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-white/20 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-semibold capitalize">
                          {trip.status}
                        </span>
                        {daysAway > 0 && trip.status !== "completed" && (
                          <span className="rounded-full bg-black/40 px-2.5 py-0.5 text-[11px] font-medium">
                            {daysAway} Days
                          </span>
                        )}
                      </div>
                      <div>
                        <h3 className="text-base font-bold leading-snug line-clamp-1">
                          {trip.name}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-white/85">
                          <MapPin className="h-3 w-3" />
                          {trip.main_destination} •{" "}
                          {format(parseISO(trip.start_date), "MMM d")}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-white/95">
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {trip.traveller_count}
                          </span>
                          <span className="font-semibold">
                            {formatCurrency(spent, trip.currency)} /{" "}
                            {formatCurrency(trip.estimated_budget, trip.currency)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Video-Inspired Analytics Grid: Budget Summary + Expense Donut + Budget vs Actual + Packing */}
        {isVisible("analyticsGrid") && (
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Budget Summary & Top Categories */}
            <Card className="lg:col-span-5">
              <CardHeader className="pb-2">
                <CardTitle>Budget Summary &amp; Top Categories</CardTitle>
                <CardDescription>Across all active trips</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-bg-primary p-3">
                    <p className="text-[11px] font-semibold uppercase text-text-secondary">
                      Est. Budgets
                    </p>
                    <p className="mt-0.5 text-base font-bold text-text-primary">
                      {formatCurrency(totalEstimatedBudget, currency)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-bg-primary p-3">
                    <p className="text-[11px] font-semibold uppercase text-text-secondary">
                      Actual Cost
                    </p>
                    <p className="mt-0.5 text-base font-bold text-accent-primary">
                      {formatCurrency(totalTravelSpending, currency)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-bg-primary p-3">
                    <p className="text-[11px] font-semibold uppercase text-text-secondary">
                      Avg / Person
                    </p>
                    <p className="mt-0.5 text-base font-bold text-text-primary">
                      {formatCurrency(avgPerTraveller, currency)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-bg-primary p-3">
                    <p className="text-[11px] font-semibold uppercase text-text-secondary">
                      Difference
                    </p>
                    <p
                      className={`mt-0.5 text-base font-bold ${
                        totalEstimatedBudget - totalTravelSpending < 0
                          ? "text-[#C46B67]"
                          : "text-[#2E7D5B]"
                      }`}
                    >
                      {formatCurrency(
                        totalEstimatedBudget - totalTravelSpending,
                        currency
                      )}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                    Top Expense Categories
                  </p>
                  {categoryBreakdown.length === 0 ? (
                    <p className="text-xs text-text-secondary">
                      No expenses recorded yet.
                    </p>
                  ) : (
                    categoryBreakdown.slice(0, 4).map((c, idx) => (
                      <div
                        key={c.name}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="flex items-center gap-2 font-medium text-text-primary">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor:
                                chartColors[idx % chartColors.length],
                            }}
                          />
                          {c.name}
                        </span>
                        <span className="font-semibold text-text-primary">
                          {formatCurrency(c.value, currency)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Expense Breakdown Donut + Budget vs Actual Bar */}
            <Card className="lg:col-span-7">
              <CardHeader className="flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle>Spending &amp; Budget Analytics</CardTitle>
                  <CardDescription>
                    Category share &amp; planned vs actual
                  </CardDescription>
                </div>
                <Link
                  href="/reports"
                  className="text-xs font-semibold text-accent-primary hover:underline"
                >
                  Full Reports →
                </Link>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2 items-center">
                <div className="h-52">
                  {categoryBreakdown.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryBreakdown.slice(0, 6)}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={42}
                          outerRadius={70}
                          paddingAngle={3}
                        >
                          {categoryBreakdown.slice(0, 6).map((_, index) => (
                            <Cell
                              key={index}
                              fill={chartColors[index % chartColors.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val) =>
                            formatCurrency(Number(val ?? 0), currency)
                          }
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-text-secondary">
                      Add expenses to view breakdown
                    </div>
                  )}
                </div>

                <div className="h-52">
                  {budgetVsActualData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={budgetVsActualData}>
                        <XAxis
                          dataKey="name"
                          stroke={theme.textSecondary}
                          fontSize={11}
                        />
                        <YAxis stroke={theme.textSecondary} fontSize={11} />
                        <Tooltip
                          formatter={(val) =>
                            formatCurrency(Number(val ?? 0), currency)
                          }
                        />
                        <Bar
                          dataKey="Budget"
                          fill={theme.accentSoft}
                          stroke={theme.accentPrimary}
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="Actual"
                          fill={theme.accentPrimary}
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-text-secondary">
                      Create a trip to compare budget vs actual
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Bottom Section: Recent Bookings & Spender / Packing Distribution */}
        {isVisible("recentBookings") && (
          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader className="flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle>Bookings &amp; Reservations</CardTitle>
                  <CardDescription>
                    {bookings.length} total reservations
                  </CardDescription>
                </div>
                <Link
                  href="/bookings"
                  className="text-xs font-semibold text-accent-primary hover:underline"
                >
                  View all
                </Link>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {bookings.length === 0 ? (
                  <p className="py-5 text-center text-xs text-text-secondary">
                    No bookings yet.
                  </p>
                ) : (
                  bookings.slice(0, 4).map((b) => {
                    const remaining = roundCurrency(
                      Math.max(0, b.total_price - b.deposit_paid)
                    );
                    return (
                      <Link
                        key={b.id}
                        href={`/trips/${b.trip_id}?tab=bookings`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-primary/40 p-3 hover:bg-accent-soft/40 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-primary">
                            <Plane className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-text-primary">
                              {b.title}
                            </p>
                            <p className="truncate text-xs text-text-secondary">
                              {b.provider || b.category} •{" "}
                              {b.start_datetime
                                ? b.start_datetime.slice(0, 10)
                                : "Date TBD"}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-text-primary">
                            {formatCurrency(b.total_price, b.currency)}
                          </p>
                          <p className="text-[11px] text-text-secondary">
                            {remaining > 0
                              ? `Due ${formatCurrency(remaining, b.currency)}`
                              : "Paid"}
                          </p>
                        </div>
                      </Link>
                    );
                  })
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader className="flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle>Spender Distribution &amp; Packing</CardTitle>
                  <CardDescription>
                    Group balances &amp; luggage readiness
                  </CardDescription>
                </div>
                <Link
                  href="/packing"
                  className="text-xs font-semibold text-accent-primary hover:underline"
                >
                  Packing →
                </Link>
              </CardHeader>
              <CardContent className="space-y-4">
                {spenderRows.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-border-subtle text-left font-semibold uppercase text-text-secondary">
                          <th className="py-1.5">Traveller</th>
                          <th className="py-1.5 text-right">Paid</th>
                          <th className="py-1.5 text-right">Share</th>
                          <th className="py-1.5 text-right">Net</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {spenderRows.slice(0, 4).map((r) => (
                          <tr key={r.id}>
                            <td className="py-2 font-medium text-text-primary">
                              {r.name}
                            </td>
                            <td className="py-2 text-right">
                              {formatCurrency(r.paid, currency)}
                            </td>
                            <td className="py-2 text-right">
                              {formatCurrency(r.share, currency)}
                            </td>
                            <td
                              className={`py-2 text-right font-semibold ${
                                r.net >= 0 ? "text-[#2E7D5B]" : "text-[#C46B67]"
                              }`}
                            >
                              {r.net >= 0 ? "+" : ""}
                              {formatCurrency(r.net, currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {packingByTraveller.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary flex items-center gap-1.5">
                      <Luggage className="h-3.5 w-3.5 text-accent-primary" />
                      Packing Progress
                    </p>
                    {packingByTraveller.slice(0, 3).map((p) => (
                      <div key={p.name} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-text-primary">
                            {p.name}
                          </span>
                          <span className="text-text-secondary">
                            {p.packed}/{p.total} (
                            {Math.round((p.packed / p.total) * 100)}%)
                          </span>
                        </div>
                        <ProgressBar value={p.packed} max={p.total} />
                      </div>
                    ))}
                  </div>
                ) : (
                  spenderRows.length === 0 && (
                    <p className="py-4 text-center text-xs text-text-secondary">
                      Add group expenses or packing items inside a trip to see live progress here.
                    </p>
                  )
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* RIGHT CONTEXT PANEL */}
      {isVisible("rightPanel") && (
        <aside className="w-full xl:w-80 shrink-0 space-y-5">
          {/* Monthly Travel Wallet Card */}
          <div
            className="rounded-2xl p-5 text-white shadow-md space-y-4"
            style={{
              background: `linear-gradient(135deg, ${theme.accentPrimary} 0%, ${theme.accentHover} 100%)`,
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-white/80">
                Monthly Travel Wallet
              </span>
              <CreditCard className="h-5 w-5 text-white/85" />
            </div>
            <div>
              <p className="text-xs text-white/80">
                {format(now, "MMMM yyyy")} Remaining
              </p>
              <p className="mt-1 text-2xl font-bold">
                {formatCurrency(monthSummary.remainingBudget, currency)}
              </p>
            </div>
            <div className="flex items-center justify-between border-t border-white/20 pt-3 text-xs">
              <div>
                <p className="text-white/75">Planned</p>
                <p className="font-semibold">
                  {formatCurrency(monthSummary.plannedBudget, currency)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-white/75">Spent</p>
                <p className="font-semibold">
                  {formatCurrency(monthSummary.actualSpending, currency)}
                </p>
              </div>
            </div>
          </div>

          {/* Destinations Visited / Planned */}
          <Card>
            <CardContent className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-text-primary flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-accent-primary" />
                  Destinations
                </span>
                <span className="text-xs text-text-secondary">
                  {destinations.length} stops
                </span>
              </div>
              {destinations.length === 0 ? (
                <p className="text-xs text-text-secondary">
                  Add countries and cities inside your trips.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {destinations.slice(0, 8).map((d) => (
                    <Badge key={d.id} variant="teal">
                      {d.city ? `${d.city}, ${d.country}` : d.country}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Mini Travel Calendar */}
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-text-primary">
                  {format(calMonth, "MMMM yyyy")}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCalMonth((m) => subMonths(m, 1))}
                    className="rounded-lg p-1 text-text-secondary hover:bg-accent-soft cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalMonth((m) => addMonths(m, 1))}
                    className="rounded-lg p-1 text-text-secondary hover:bg-accent-soft cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
                {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                  <span
                    key={i}
                    className="font-semibold text-text-secondary py-1"
                  >
                    {d}
                  </span>
                ))}
                {calendarDays.map((day) => {
                  const key = format(day, "yyyy-MM-dd");
                  const isTripDay = tripDateSet.has(key);
                  const inMonth = isSameMonth(day, calMonth);
                  return (
                    <span
                      key={key}
                      className={`flex h-7 w-7 mx-auto items-center justify-center rounded-full text-xs ${
                        isTripDay
                          ? "bg-accent-primary text-white font-bold"
                          : inMonth
                          ? "text-text-primary"
                          : "text-text-secondary/40"
                      }`}
                    >
                      {format(day, "d")}
                    </span>
                  );
                })}
              </div>
              <Link
                href="/calendar"
                className="block text-center text-xs font-semibold text-accent-primary hover:underline pt-1"
              >
                Open Full Travel Calendar →
              </Link>
            </CardContent>
          </Card>

          {/* Quick Booking / Transportation Shortcuts */}
          <Card>
            <CardContent className="p-4 space-y-3">
              <span className="text-sm font-semibold text-text-primary block">
                Quick Add &amp; Transport
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "Flight", icon: <Plane className="h-4 w-4" />, href: "/bookings?new=1" },
                  { label: "Train", icon: <Train className="h-4 w-4" />, href: "/bookings?new=1" },
                  { label: "Hotel", icon: <Hotel className="h-4 w-4" />, href: "/bookings?new=1" },
                  { label: "Car", icon: <Car className="h-4 w-4" />, href: "/bookings?new=1" },
                  { label: "Budget", icon: <Wallet className="h-4 w-4" />, href: "/budgets" },
                  { label: "More", icon: <Plus className="h-4 w-4" />, href: "/trips?new=1" },
                ].map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex flex-col items-center justify-center gap-1 rounded-xl border border-border-subtle bg-bg-primary/60 py-3 text-xs font-medium text-text-primary hover:border-accent-primary hover:bg-accent-soft transition-colors"
                  >
                    <span className="text-accent-primary">{item.icon}</span>
                    <span>{item.label}</span>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </aside>
      )}

      {/* Customize Widgets Dialog */}
      <Dialog
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Customize Dashboard"
        description="Show or hide dashboard sections."
        maxWidth="sm"
      >
        <div className="space-y-2.5">
          {Object.entries(WIDGET_LABELS).map(([key, label]) => {
            const visible = isVisible(key);
            return (
              <label
                key={key}
                className="flex items-center justify-between rounded-xl border border-border-subtle px-3.5 py-2.5 text-sm cursor-pointer hover:bg-bg-primary"
              >
                <span className="font-medium text-text-primary">{label}</span>
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={() => toggleWidget(key)}
                  className="h-4 w-4 accent-[#286E70]"
                />
              </label>
            );
          })}
        </div>
      </Dialog>
    </div>
  );
}
