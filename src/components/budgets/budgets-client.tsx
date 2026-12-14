"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Plus,
  Download,
  Copy,
  Search,
  Wallet,
  Receipt,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";
import { updateStore, createId, appendActivity } from "@/lib/local-store";
import { formatCurrency } from "@/lib/utils";
import { DEFAULT_EXPENSE_CATEGORIES } from "@/lib/constants";
import {
  calculateMonthlyBudgetSummary,
  convertCurrency,
  roundCurrency,
} from "@/lib/finance";
import type {
  MonthlyTravelBudget,
  Trip,
  Expense,
  Booking,
  TravellerProfile,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

export function BudgetsClient({
  userId,
  defaultCurrency,
  initialBudgets,
  trips,
  initialExpenses,
  bookings,
  travellers,
}: {
  userId: string;
  defaultCurrency: string;
  initialBudgets: MonthlyTravelBudget[];
  trips: Trip[];
  initialExpenses: Expense[];
  bookings: Booking[];
  travellers: TravellerProfile[];
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  const now = new Date();

  const [budgets, setBudgets] = useState<MonthlyTravelBudget[]>(initialBudgets);
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [selYear, setSelYear] = useState(now.getFullYear());
  const [selMonth, setSelMonth] = useState(now.getMonth() + 1);

  // Filters
  const [search, setSearch] = useState("");
  const [tripFilter, setTripFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Monthly Budget Modal
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [plannedAmt, setPlannedAmt] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [saving, setSaving] = useState(false);

  // Add Global Expense Modal
  const [expOpen, setExpOpen] = useState(false);
  const [expTripId, setExpTripId] = useState(trips[0]?.id || "");
  const [expTitle, setExpTitle] = useState("");
  const [expCat, setExpCat] = useState<string>(DEFAULT_EXPENSE_CATEGORIES[5]);
  const [expDate, setExpDate] = useState(format(now, "yyyy-MM-dd"));
  const [expAmt, setExpAmt] = useState("");
  const [expCurr, setExpCurr] = useState(defaultCurrency);
  const [expRate, setExpRate] = useState("1");
  const [expStatus, setExpStatus] = useState<Expense["payment_status"]>("paid");
  const [expType, setExpType] = useState<Expense["expense_type"]>("personal");
  const [expPaidBy, setExpPaidBy] = useState(travellers[0]?.id || "");

  useEffect(() => {
    if (searchParams.get("newExpense") === "1") {
      setExpOpen(true);
    }
  }, [searchParams]);

  const activeBudgetRow = budgets.find(
    (b) => b.budget_year === selYear && b.budget_month === selMonth
  );

  const monthPrefix = `${selYear}-${String(selMonth).padStart(2, "0")}`;
  const monthExpenses = useMemo(
    () =>
      expenses.filter(
        (e) =>
          !e.is_deleted &&
          e.expense_date.startsWith(monthPrefix) &&
          e.payment_status !== "cancelled" &&
          e.payment_status !== "refunded"
      ),
    [expenses, monthPrefix]
  );

  const monthSummary = calculateMonthlyBudgetSummary({
    plannedBudget: activeBudgetRow?.planned_amount ?? 0,
    expenses: monthExpenses,
    committedBookings: bookings,
  });

  // Annual overview
  const annualStats = useMemo(() => {
    const yearBudgets = budgets.filter((b) => b.budget_year === selYear);
    const annualPlanned = roundCurrency(
      yearBudgets.reduce((s, b) => s + b.planned_amount, 0)
    );
    const yearExpenses = expenses.filter(
      (e) =>
        !e.is_deleted &&
        e.expense_date.startsWith(`${selYear}-`) &&
        e.payment_status !== "cancelled" &&
        e.payment_status !== "refunded"
    );
    const annualSpent = roundCurrency(
      yearExpenses.reduce((s, e) => s + e.base_amount, 0)
    );
    return {
      annualPlanned,
      annualSpent,
      annualRemaining: roundCurrency(annualPlanned - annualSpent),
      avgMonthly: roundCurrency(annualSpent / 12),
    };
  }, [budgets, expenses, selYear]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      if (e.is_deleted) return false;
      if (tripFilter !== "all" && e.trip_id !== tripFilter) return false;
      if (catFilter !== "all" && e.category_name !== catFilter) return false;
      if (statusFilter !== "all" && e.payment_status !== statusFilter)
        return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          e.title.toLowerCase().includes(q) ||
          e.category_name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [expenses, tripFilter, catFilter, statusFilter, search]);

  async function saveMonthlyBudget(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseFloat(plannedAmt);
    if (!Number.isFinite(amt) || amt < 0) return;
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const existing = budgets.find(
        (b) => b.budget_year === selYear && b.budget_month === selMonth
      );
      const data: MonthlyTravelBudget = {
        id: existing?.id || createId(),
        user_id: userId,
        budget_month: selMonth,
        budget_year: selYear,
        planned_amount: amt,
        currency: defaultCurrency,
        is_recurring: isRecurring,
        notes: null,
        created_at: existing?.created_at || nowIso,
        updated_at: nowIso,
      };
      updateStore((prev) => {
        const rest = prev.monthlyBudgets.filter(
          (b) => !(b.budget_year === selYear && b.budget_month === selMonth)
        );
        return { ...prev, monthlyBudgets: [...rest, data] };
      });
      setBudgets((prev) => {
        const rest = prev.filter(
          (b) => !(b.budget_year === selYear && b.budget_month === selMonth)
        );
        return [...rest, data];
      });
      toast({ title: "Monthly budget saved" });
      setBudgetOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function copyPreviousMonth() {
    const prevMonth = selMonth === 1 ? 12 : selMonth - 1;
    const prevYear = selMonth === 1 ? selYear - 1 : selYear;
    const prev = budgets.find(
      (b) => b.budget_year === prevYear && b.budget_month === prevMonth
    );
    if (!prev) {
      toast({
        title: "No previous month budget found",
        type: "info",
      });
      return;
    }
    const nowIso = new Date().toISOString();
    const data: MonthlyTravelBudget = {
      id: createId(),
      user_id: userId,
      budget_month: selMonth,
      budget_year: selYear,
      planned_amount: prev.planned_amount,
      currency: prev.currency,
      is_recurring: prev.is_recurring,
      notes: null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    updateStore((store) => {
      const rest = store.monthlyBudgets.filter(
        (b) => !(b.budget_year === selYear && b.budget_month === selMonth)
      );
      return { ...store, monthlyBudgets: [...rest, data] };
    });
    setBudgets((p) => [
      ...p.filter(
        (b) => !(b.budget_year === selYear && b.budget_month === selMonth)
      ),
      data,
    ]);
    toast({ title: "Copied previous month's budget" });
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!expTripId) {
      toast({ title: "Create a trip first", type: "error" });
      return;
    }
    const orig = parseFloat(expAmt);
    const rate = parseFloat(expRate) || 1;
    if (!expTitle.trim() || !Number.isFinite(orig) || orig <= 0) return;

    const baseAmt = convertCurrency(orig, rate);
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const data: Expense = {
        id: createId(),
        trip_id: expTripId,
        destination_id: null,
        booking_id: null,
        user_id: userId,
        title: expTitle.trim(),
        category_id: null,
        category_name: expCat,
        expense_date: expDate,
        original_amount: orig,
        original_currency: expCurr,
        exchange_rate: rate,
        rate_source: expCurr === defaultCurrency ? "base" : "manual",
        base_amount: baseAmt,
        base_currency: defaultCurrency,
        description: null,
        paid_by_traveller_id: expPaidBy || null,
        expense_type: expType,
        split_method: "equal",
        payment_status: expStatus,
        payment_method: "Card",
        receipt_url: null,
        notes: null,
        is_deleted: false,
        created_at: nowIso,
        updated_at: nowIso,
      };
      updateStore((prev) =>
        appendActivity(
          { ...prev, expenses: [data, ...prev.expenses] },
          `Recorded expense "${data.title}"`,
          "expense",
          expTripId,
          "created"
        )
      );
      setExpenses((prev) => [data, ...prev]);
      toast({ title: "Expense recorded" });
      setExpOpen(false);
      setExpTitle("");
      setExpAmt("");
    } finally {
      setSaving(false);
    }
  }

  async function deleteExpense(id: string) {
    updateStore((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) =>
        e.id === id ? { ...e, is_deleted: true } : e
      ),
    }));
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    toast({ title: "Expense removed" });
  }

  function exportCsv() {
    const headers = [
      "Date",
      "Title",
      "Trip",
      "Category",
      "Original Amount",
      "Original Currency",
      "Base Amount",
      "Base Currency",
      "Status",
    ];
    const rows = filteredExpenses.map((e) => {
      const tripName = trips.find((t) => t.id === e.trip_id)?.name || "";
      return [
        e.expense_date,
        `"${e.title.replace(/"/g, '""')}"`,
        `"${tripName.replace(/"/g, '""')}"`,
        e.category_name,
        e.original_amount,
        e.original_currency,
        e.base_amount,
        e.base_currency,
        e.payment_status,
      ].join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `trip-planner-expenses-${format(now, "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div
        data-tour="budgets-header"
        className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
            Budget &amp; Expenses
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Manage your personal monthly travel budget separately from trip budgets and actual expenses.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={exportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setPlannedAmt(String(activeBudgetRow?.planned_amount ?? ""));
              setBudgetOpen(true);
            }}
          >
            <Wallet className="h-4 w-4" />
            Set Monthly Budget
          </Button>
          <Button onClick={() => setExpOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </div>

      {/* Monthly Budget & Annual Overview */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>
                Monthly Travel Budget —{" "}
                {format(new Date(selYear, selMonth - 1, 1), "MMMM yyyy")}
              </CardTitle>
              <CardDescription>
                Actual trip expenses recorded in this month automatically appear here.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={String(selMonth)}
                onChange={(e) => setSelMonth(Number(e.target.value))}
                className="w-32"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {format(new Date(2026, m - 1, 1), "MMMM")}
                  </option>
                ))}
              </Select>
              <Select
                value={String(selYear)}
                onChange={(e) => setSelYear(Number(e.target.value))}
                className="w-24"
              >
                {[selYear - 1, selYear, selYear + 1].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </Select>
              <Button
                size="sm"
                variant="outline"
                onClick={copyPreviousMonth}
                title="Copy previous month's budget"
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary">
                Actual Spending:{" "}
                <strong className="text-text-primary">
                  {formatCurrency(monthSummary.actualSpending, defaultCurrency)}
                </strong>
              </span>
              <span className="text-text-secondary">
                Planned:{" "}
                <strong className="text-text-primary">
                  {formatCurrency(monthSummary.plannedBudget, defaultCurrency)}
                </strong>
              </span>
            </div>
            <ProgressBar
              value={monthSummary.actualSpending}
              max={monthSummary.plannedBudget || 1}
              variant={monthSummary.isOverBudget ? "danger" : "teal"}
            />
            <div className="grid grid-cols-3 gap-3 rounded-xl bg-bg-primary p-3.5 text-xs">
              <div>
                <p className="text-text-secondary">Remaining</p>
                <p
                  className={`mt-0.5 font-semibold ${
                    monthSummary.isOverBudget
                      ? "text-[#C46B67]"
                      : "text-[#43876E]"
                  }`}
                >
                  {formatCurrency(monthSummary.remainingBudget, defaultCurrency)}
                </p>
              </div>
              <div>
                <p className="text-text-secondary">Paid</p>
                <p className="mt-0.5 font-semibold text-text-primary">
                  {formatCurrency(monthSummary.amountPaid, defaultCurrency)}
                </p>
              </div>
              <div>
                <p className="text-text-secondary">Committed Unpaid</p>
                <p className="mt-0.5 font-semibold text-[#D39A4F]">
                  {formatCurrency(
                    monthSummary.committedUpcoming,
                    defaultCurrency
                  )}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>{selYear} Annual Travel Overview</CardTitle>
            <CardDescription>Full-year budget and spending summary</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-bg-primary p-3.5">
              <p className="text-xs text-text-secondary">Annual Planned</p>
              <p className="mt-1 text-lg font-bold text-text-primary">
                {formatCurrency(annualStats.annualPlanned, defaultCurrency)}
              </p>
            </div>
            <div className="rounded-xl bg-bg-primary p-3.5">
              <p className="text-xs text-text-secondary">Annual Spent</p>
              <p className="mt-1 text-lg font-bold text-accent-primary">
                {formatCurrency(annualStats.annualSpent, defaultCurrency)}
              </p>
            </div>
            <div className="rounded-xl bg-bg-primary p-3.5">
              <p className="text-xs text-text-secondary">Annual Remaining</p>
              <p className="mt-1 text-lg font-bold text-[#43876E]">
                {formatCurrency(annualStats.annualRemaining, defaultCurrency)}
              </p>
            </div>
            <div className="rounded-xl bg-bg-primary p-3.5">
              <p className="text-xs text-text-secondary">Monthly Average</p>
              <p className="mt-1 text-lg font-bold text-text-primary">
                {formatCurrency(annualStats.avgMonthly, defaultCurrency)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Global Expense Tracker */}
      <Card>
        <CardHeader>
          <CardTitle>All Travel Expenses ({filteredExpenses.length})</CardTitle>
          <CardDescription>
            Filter by trip, category, or payment status
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search expenses..."
                className="pl-9"
              />
            </div>
            <Select
              value={tripFilter}
              onChange={(e) => setTripFilter(e.target.value)}
            >
              <option value="all">All Trips</option>
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
            <Select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
            >
              <option value="all">All Categories</option>
              {DEFAULT_EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="partially_paid">Partially Paid</option>
              <option value="unpaid">Unpaid</option>
              <option value="refunded">Refunded</option>
            </Select>
          </div>

          {filteredExpenses.length === 0 ? (
            <EmptyState
              icon={<Receipt className="h-6 w-6" />}
              title="No expenses match your filters"
              description="Record an expense for any trip to see it tracked here and in your monthly budget."
              actionLabel="Add Expense"
              onAction={() => setExpOpen(true)}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-subtle text-left text-xs font-semibold uppercase text-text-secondary">
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Expense</th>
                    <th className="py-2.5 pr-4">Trip</th>
                    <th className="py-2.5 pr-4">Category</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4 text-right">Amount</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7EAE8]">
                  {filteredExpenses.map((e) => {
                    const tripObj = trips.find((t) => t.id === e.trip_id);
                    return (
                      <tr key={e.id}>
                        <td className="py-3 pr-4 text-xs text-text-secondary whitespace-nowrap">
                          {e.expense_date}
                        </td>
                        <td className="py-3 pr-4 font-medium text-text-primary">
                          {e.title}
                        </td>
                        <td className="py-3 pr-4 text-xs">
                          {tripObj ? (
                            <Link
                              href={`/trips/${tripObj.id}?tab=expenses`}
                              className="text-accent-primary hover:underline"
                            >
                              {tripObj.name}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant="outline">{e.category_name}</Badge>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge
                            variant={
                              e.payment_status === "paid"
                                ? "success"
                                : e.payment_status === "partially_paid"
                                ? "warning"
                                : "danger"
                            }
                          >
                            {e.payment_status.replace("_", " ")}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4 text-right font-semibold text-text-primary whitespace-nowrap">
                          {formatCurrency(e.base_amount, e.base_currency)}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => deleteExpense(e.id)}
                            className="rounded p-1 text-text-secondary hover:text-[#C46B67] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Set Monthly Budget Dialog */}
      <Dialog
        open={budgetOpen}
        onClose={() => setBudgetOpen(false)}
        title={`Set Budget for ${format(
          new Date(selYear, selMonth - 1, 1),
          "MMMM yyyy"
        )}`}
        maxWidth="sm"
      >
        <form onSubmit={saveMonthlyBudget} className="space-y-4">
          <div>
            <Label>Planned Travel Budget ({defaultCurrency})</Label>
            <Input
              type="number"
              min="0"
              step="10"
              required
              value={plannedAmt}
              onChange={(e) => setPlannedAmt(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-text-primary cursor-pointer">
            <input
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="h-4 w-4 accent-[#286E70]"
            />
            Recurring monthly budget
          </label>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setBudgetOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Save Budget
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Add Global Expense Dialog */}
      <Dialog
        open={expOpen}
        onClose={() => {
          setExpOpen(false);
          if (searchParams.get("newExpense")) router.replace("/budgets");
        }}
        title="Record Travel Expense"
        maxWidth="lg"
      >
        <form onSubmit={handleAddExpense} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Trip</Label>
              <Select
                required
                value={expTripId}
                onChange={(e) => setExpTripId(e.target.value)}
              >
                <option value="">Select a trip...</option>
                {trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label>Title</Label>
              <Input
                required
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="e.g. Shinkansen Tickets"
              />
            </div>
            <div>
              <Label>Category</Label>
              <Select
                value={expCat}
                onChange={(e) => setExpCat(e.target.value)}
              >
                {DEFAULT_EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                required
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Amount</Label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={expAmt}
                onChange={(e) => setExpAmt(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Currency</Label>
                <Input
                  value={expCurr}
                  onChange={(e) => setExpCurr(e.target.value.toUpperCase())}
                />
              </div>
              <div>
                <Label>Rate to {defaultCurrency}</Label>
                <Input
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  value={expRate}
                  onChange={(e) => setExpRate(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label>Expense Type</Label>
              <Select
                value={expType}
                onChange={(e) =>
                  setExpType(e.target.value as Expense["expense_type"])
                }
              >
                <option value="personal">Personal</option>
                <option value="shared">Shared</option>
                <option value="family">Family</option>
                <option value="group">Group</option>
                <option value="business">Business</option>
              </Select>
            </div>
            <div>
              <Label>Payment Status</Label>
              <Select
                value={expStatus}
                onChange={(e) =>
                  setExpStatus(e.target.value as Expense["payment_status"])
                }
              >
                <option value="paid">Paid</option>
                <option value="partially_paid">Partially Paid</option>
                <option value="unpaid">Unpaid</option>
              </Select>
            </div>
            {travellers.length > 0 && (
              <div className="sm:col-span-2">
                <Label>Paid By</Label>
                <Select
                  value={expPaidBy}
                  onChange={(e) => setExpPaidBy(e.target.value)}
                >
                  <option value="">Select traveller...</option>
                  {travellers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setExpOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Save Expense
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
