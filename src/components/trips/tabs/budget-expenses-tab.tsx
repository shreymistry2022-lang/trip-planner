"use client";

import React, { useState, useMemo } from "react";
import {
  Plus,
  Trash2,
  CreditCard,
  ArrowRight,
  CheckCircle2,
  Receipt,
} from "lucide-react";
import { format } from "date-fns";
import { updateStore, createId, appendActivity } from "@/lib/local-store";
import { formatCurrency } from "@/lib/utils";
import { DEFAULT_EXPENSE_CATEGORIES } from "@/lib/constants";
import {
  calculateExpenseSplit,
  calculateGroupSettlements,
  calculateOutstanding,
  calculateCostPerTraveller,
  convertCurrency,
  roundCurrency,
} from "@/lib/finance";
import type {
  Trip,
  TripBudget,
  TripMember,
  Expense,
  ExpenseShare,
  ExpensePayment,
  Settlement,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

export function BudgetExpensesTab({
  trip,
  userId,
  tripBudgets,
  setTripBudgets,
  members,
  expenses,
  setExpenses,
  shares,
  setShares,
  payments,
  setPayments,
  settlements,
  setSettlements,
  mode,
}: {
  trip: Trip;
  userId: string;
  tripBudgets: TripBudget[];
  setTripBudgets: React.Dispatch<React.SetStateAction<TripBudget[]>>;
  members: TripMember[];
  expenses: Expense[];
  setExpenses: React.Dispatch<React.SetStateAction<Expense[]>>;
  shares: ExpenseShare[];
  setShares: React.Dispatch<React.SetStateAction<ExpenseShare[]>>;
  payments: ExpensePayment[];
  setPayments: React.Dispatch<React.SetStateAction<ExpensePayment[]>>;
  settlements: Settlement[];
  setSettlements: React.Dispatch<React.SetStateAction<Settlement[]>>;
  mode: "budget" | "expenses" | "settlements";
}) {
  const { toast } = useToast();
  const [allocOpen, setAllocOpen] = useState(false);
  const [allocCat, setAllocCat] = useState<string>(DEFAULT_EXPENSE_CATEGORIES[0]);
  const [allocAmt, setAllocAmt] = useState("");

  const [expOpen, setExpOpen] = useState(false);
  const [expTitle, setExpTitle] = useState("");
  const [expCat, setExpCat] = useState<string>(DEFAULT_EXPENSE_CATEGORIES[5]);
  const [expDate, setExpDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [expAmt, setExpAmt] = useState("");
  const [expCurr, setExpCurr] = useState(trip.currency);
  const [expRate, setExpRate] = useState("1");
  const [expPaidBy, setExpPaidBy] = useState("");
  const [expType, setExpType] = useState<Expense["expense_type"]>("shared");
  const [expSplitMethod, setExpSplitMethod] =
    useState<Expense["split_method"]>("equal");
  const [expStatus, setExpStatus] =
    useState<Expense["payment_status"]>("paid");
  const [customSplits, setCustomSplits] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Partial payment modal
  const [payExpense, setPayExpense] = useState<Expense | null>(null);
  const [payAmt, setPayAmt] = useState("");
  const [payDate, setPayDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [payMethod, setPayMethod] = useState("Card");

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

  const totalActual = roundCurrency(
    validExpenses.reduce((s, e) => s + e.base_amount, 0)
  );
  const remainingTripBudget = roundCurrency(trip.estimated_budget - totalActual);

  const tripTravellers = useMemo(
    () =>
      members
        .map((m) => m.traveller)
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [members]
  );

  const avgCostPerPerson = calculateCostPerTraveller(
    totalActual,
    tripTravellers.length || trip.traveller_count
  );

  const { balances, suggestedTransfers } = useMemo(
    () =>
      calculateGroupSettlements({
        travellers: tripTravellers.map((t) => ({ id: t.id, name: t.name })),
        expenses: validExpenses,
        shares,
        settlements,
      }),
    [tripTravellers, validExpenses, shares, settlements]
  );

  async function saveCategoryBudget(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseFloat(allocAmt);
    if (!Number.isFinite(amt) || amt < 0) return;
    setSaving(true);
    try {
      const data: TripBudget = {
        id: createId(),
        trip_id: trip.id,
        user_id: userId,
        category_id: null,
        category_name: allocCat,
        planned_amount: amt,
        notes: null,
      };
      updateStore((prev) => ({
        ...prev,
        tripBudgets: [...prev.tripBudgets, data],
      }));
      setTripBudgets((prev) => [...prev, data]);
      toast({ title: "Category budget added" });
      setAllocOpen(false);
      setAllocAmt("");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    const orig = parseFloat(expAmt);
    const rate = parseFloat(expRate) || 1;
    if (!expTitle.trim() || !Number.isFinite(orig) || orig <= 0) return;

    const baseAmount = convertCurrency(orig, rate);

    let computedShares: {
      travellerId: string;
      shareAmount: number;
      sharePercentage: number;
    }[] = [];

    if (tripTravellers.length > 0) {
      try {
        const inputs = tripTravellers.map((t) => ({
          travellerId: t.id,
          customAmount: parseFloat(customSplits[t.id] || "0") || 0,
          percentage: parseFloat(customSplits[t.id] || "0") || 0,
          weight: parseFloat(customSplits[t.id] || "1") || 1,
          included:
            expSplitMethod === "selected"
              ? customSplits[t.id] !== "0"
              : true,
        }));
        computedShares = calculateExpenseSplit(
          baseAmount,
          expSplitMethod,
          inputs
        );
      } catch (err) {
        toast({
          title: "Split error",
          description: err instanceof Error ? err.message : "Check split values",
          type: "error",
        });
        return;
      }
    }

    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const exp: Expense = {
        id: createId(),
        trip_id: trip.id,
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
        rate_source: expCurr === trip.currency ? "base" : "manual",
        base_amount: baseAmount,
        base_currency: trip.currency,
        description: null,
        paid_by_traveller_id: expPaidBy || tripTravellers[0]?.id || null,
        expense_type: expType,
        split_method: expSplitMethod,
        payment_status: expStatus,
        payment_method: "Card",
        receipt_url: null,
        notes: null,
        is_deleted: false,
        created_at: nowIso,
        updated_at: nowIso,
      };

      const shareRows: ExpenseShare[] = computedShares.map((s) => ({
        id: createId(),
        expense_id: exp.id,
        traveller_id: s.travellerId,
        share_amount: s.shareAmount,
        share_percentage: s.sharePercentage,
        share_weight: 1,
        is_included: s.shareAmount > 0,
      }));

      const payRow: ExpensePayment | null =
        expStatus === "paid"
          ? {
              id: createId(),
              expense_id: exp.id,
              user_id: userId,
              amount: baseAmount,
              currency: trip.currency,
              payment_date: expDate,
              payment_method: "Card",
              notes: null,
              created_at: nowIso,
            }
          : null;

      updateStore((prev) =>
        appendActivity(
          {
            ...prev,
            expenses: [exp, ...prev.expenses],
            expenseShares: [...prev.expenseShares, ...shareRows],
            expensePayments: payRow
              ? [...prev.expensePayments, payRow]
              : prev.expensePayments,
          },
          `Recorded expense "${exp.title}"`,
          "expense",
          trip.id,
          "created"
        )
      );

      if (shareRows.length > 0) setShares((prev) => [...prev, ...shareRows]);
      if (payRow) setPayments((prev) => [...prev, payRow]);
      setExpenses((prev) => [exp, ...prev]);
      toast({ title: "Expense added" });
      setExpOpen(false);
      setExpTitle("");
      setExpAmt("");
      setCustomSplits({});
    } finally {
      setSaving(false);
    }
  }

  async function recordPartialPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payExpense) return;
    const amt = parseFloat(payAmt);
    if (!Number.isFinite(amt) || amt <= 0) return;

    setSaving(true);
    try {
      const payRow: ExpensePayment = {
        id: createId(),
        expense_id: payExpense.id,
        user_id: userId,
        amount: amt,
        currency: payExpense.base_currency,
        payment_date: payDate,
        payment_method: payMethod,
        notes: null,
        created_at: new Date().toISOString(),
      };

      const updatedPayments = [...payments, payRow];
      setPayments(updatedPayments);

      const expPayments = updatedPayments
        .filter((p) => p.expense_id === payExpense.id)
        .map((p) => p.amount);
      const out = calculateOutstanding(payExpense.base_amount, expPayments);
      const newStatus: Expense["payment_status"] =
        out.status === "paid" || out.status === "overpaid"
          ? "paid"
          : out.status === "partially_paid"
          ? "partially_paid"
          : "unpaid";

      updateStore((prev) => ({
        ...prev,
        expensePayments: [...prev.expensePayments, payRow],
        expenses: prev.expenses.map((x) =>
          x.id === payExpense.id ? { ...x, payment_status: newStatus } : x
        ),
      }));

      setExpenses((prev) =>
        prev.map((x) =>
          x.id === payExpense.id ? { ...x, payment_status: newStatus } : x
        )
      );
      toast({ title: "Payment recorded" });
      setPayExpense(null);
      setPayAmt("");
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

  async function markSettlementPaid(
    fromId: string,
    toId: string,
    amount: number
  ) {
    const data: Settlement = {
      id: createId(),
      trip_id: trip.id,
      user_id: userId,
      from_traveller_id: fromId,
      to_traveller_id: toId,
      amount,
      currency: trip.currency,
      settlement_date: format(new Date(), "yyyy-MM-dd"),
      status: "paid",
      notes: null,
      created_at: new Date().toISOString(),
    };
    updateStore((prev) => ({
      ...prev,
      settlements: [data, ...prev.settlements],
    }));
    setSettlements((prev) => [data, ...prev]);
    toast({ title: "Settlement marked as paid" });
  }

  if (mode === "budget") {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-text-secondary">Target Trip Budget</p>
              <p className="mt-1 text-xl font-bold text-text-primary">
                {formatCurrency(trip.estimated_budget, trip.currency)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-text-secondary">Actual Trip Costs</p>
              <p className="mt-1 text-xl font-bold text-text-primary">
                {formatCurrency(totalActual, trip.currency)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-text-secondary">Remaining Budget</p>
              <p
                className={`mt-1 text-xl font-bold ${
                  remainingTripBudget < 0 ? "text-[#C46B67]" : "text-[#43876E]"
                }`}
              >
                {formatCurrency(remainingTripBudget, trip.currency)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-text-secondary">Avg Cost / Traveller</p>
              <p className="mt-1 text-xl font-bold text-accent-primary">
                {formatCurrency(avgCostPerPerson, trip.currency)}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Category Allocations</CardTitle>
              <CardDescription>
                Compare planned category budgets against actual recorded expenses
              </CardDescription>
            </div>
            <Button size="sm" onClick={() => setAllocOpen(true)}>
              <Plus className="h-4 w-4" />
              Allocate Category
            </Button>
          </CardHeader>
          <CardContent>
            {tripBudgets.length === 0 ? (
              <p className="text-sm text-text-secondary py-4">
                No category allocations yet. Add allocations to track spending per category.
              </p>
            ) : (
              <div className="space-y-4">
                {tripBudgets.map((tb) => {
                  const spent = roundCurrency(
                    validExpenses
                      .filter((e) => e.category_name === tb.category_name)
                      .reduce((s, e) => s + e.base_amount, 0)
                  );
                  const over = spent > tb.planned_amount && tb.planned_amount > 0;
                  return (
                    <div key={tb.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-text-primary">
                          {tb.category_name}
                        </span>
                        <span
                          className={
                            over
                              ? "font-semibold text-[#C46B67]"
                              : "text-text-secondary"
                          }
                        >
                          {formatCurrency(spent, trip.currency)} /{" "}
                          {formatCurrency(tb.planned_amount, trip.currency)}
                        </span>
                      </div>
                      <ProgressBar
                        value={spent}
                        max={tb.planned_amount || 1}
                        variant={over ? "danger" : "teal"}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog
          open={allocOpen}
          onClose={() => setAllocOpen(false)}
          title="Allocate Category Budget"
          maxWidth="sm"
        >
          <form onSubmit={saveCategoryBudget} className="space-y-4">
            <div>
              <Label>Category</Label>
              <Select
                value={allocCat}
                onChange={(e) => setAllocCat(e.target.value)}
              >
                {DEFAULT_EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Planned Amount ({trip.currency})</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                required
                value={allocAmt}
                onChange={(e) => setAllocAmt(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAllocOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" isLoading={saving}>
                Save Allocation
              </Button>
            </div>
          </form>
        </Dialog>
      </div>
    );
  }

  if (mode === "settlements") {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Group Balance Summary</CardTitle>
            <CardDescription>
              Net Balance = Amount Paid − Assigned Share (adjusted for completed settlements)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {balances.length === 0 ? (
              <p className="text-sm text-text-secondary">
                Add travellers to this trip to calculate group balances and settlements.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle text-left text-xs font-semibold uppercase text-text-secondary">
                      <th className="py-2.5 pr-4">Traveller</th>
                      <th className="py-2.5 pr-4 text-right">Paid</th>
                      <th className="py-2.5 pr-4 text-right">Share</th>
                      <th className="py-2.5 text-right">Net Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7EAE8]">
                    {balances.map((b) => (
                      <tr key={b.travellerId}>
                        <td className="py-3 pr-4 font-medium text-text-primary">
                          {b.name}
                        </td>
                        <td className="py-3 pr-4 text-right">
                          {formatCurrency(b.totalPaid, trip.currency)}
                        </td>
                        <td className="py-3 pr-4 text-right">
                          {formatCurrency(b.totalShare, trip.currency)}
                        </td>
                        <td
                          className={`py-3 text-right font-semibold ${
                            b.netBalance > 0
                              ? "text-[#43876E]"
                              : b.netBalance < 0
                              ? "text-[#C46B67]"
                              : "text-text-secondary"
                          }`}
                        >
                          {b.netBalance >= 0 ? "+" : ""}
                          {formatCurrency(b.netBalance, trip.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Suggested Settlements</CardTitle>
            <CardDescription>
              Minimized transfers to settle everyone&apos;s balance
            </CardDescription>
          </CardHeader>
          <CardContent>
            {suggestedTransfers.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-[#43876E]">
                <CheckCircle2 className="h-4 w-4" />
                Everyone is settled up!
              </div>
            ) : (
              <div className="space-y-3">
                {suggestedTransfers.map((tr, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border-subtle p-3.5"
                  >
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-semibold text-text-primary">
                        {tr.fromName}
                      </span>
                      <ArrowRight className="h-4 w-4 text-text-secondary" />
                      <span className="font-semibold text-text-primary">
                        {tr.toName}
                      </span>
                      <Badge variant="teal">
                        {formatCurrency(tr.amount, trip.currency)}
                      </Badge>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        markSettlementPaid(
                          tr.fromTravellerId,
                          tr.toTravellerId,
                          tr.amount
                        )
                      }
                    >
                      Mark as Paid
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Expenses Tab
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-text-primary">
            Trip Expenses ({validExpenses.length})
          </h3>
          <p className="text-xs text-text-secondary">
            Total: {formatCurrency(totalActual, trip.currency)} • Supports partial payments &amp; multi-currency snapshots
          </p>
        </div>
        <Button size="sm" onClick={() => setExpOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Expense
        </Button>
      </div>

      {validExpenses.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-6 w-6" />}
          title="No expenses recorded yet"
          description="Record accommodation, food, activities, and shared expenses to track your trip budget and group splits."
          actionLabel="Add First Expense"
          onAction={() => setExpOpen(true)}
        />
      ) : (
        <div className="space-y-2.5">
          {validExpenses.map((exp) => {
            const expPays = payments
              .filter((p) => p.expense_id === exp.id)
              .map((p) => p.amount);
            const out = calculateOutstanding(exp.base_amount, expPays);
            const payer = tripTravellers.find(
              (t) => t.id === exp.paid_by_traveller_id
            );

            return (
              <Card key={exp.id}>
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-text-primary">
                        {exp.title}
                      </span>
                      <Badge variant="outline">{exp.category_name}</Badge>
                      <Badge
                        variant={
                          exp.payment_status === "paid"
                            ? "success"
                            : exp.payment_status === "partially_paid"
                            ? "warning"
                            : "danger"
                        }
                      >
                        {exp.payment_status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-text-secondary">
                      {exp.expense_date}
                      {payer ? ` • Paid by ${payer.name}` : ""}
                      {exp.original_currency !== exp.base_currency &&
                        ` • Orig: ${formatCurrency(
                          exp.original_amount,
                          exp.original_currency
                        )} @ ${exp.exchange_rate}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <div className="text-right">
                      <p className="font-semibold text-text-primary">
                        {formatCurrency(exp.base_amount, exp.base_currency)}
                      </p>
                      {out.outstanding > 0 && exp.payment_status !== "paid" && (
                        <p className="text-[11px] text-[#C46B67]">
                          Due: {formatCurrency(out.outstanding, exp.base_currency)}
                        </p>
                      )}
                    </div>
                    {exp.payment_status !== "paid" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPayExpense(exp);
                          setPayAmt(String(out.outstanding));
                        }}
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Pay
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteExpense(exp.id)}
                      className="rounded p-1.5 text-text-secondary hover:text-[#C46B67] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Expense Dialog */}
      <Dialog
        open={expOpen}
        onClose={() => setExpOpen(false)}
        title="Add Trip Expense"
        maxWidth="lg"
      >
        <form onSubmit={handleAddExpense} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Expense Title</Label>
              <Input
                required
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="e.g. Dinner in Trastevere"
              />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={expCat} onChange={(e) => setExpCat(e.target.value)}>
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
                <Label>Rate to {trip.currency}</Label>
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

            {tripTravellers.length > 0 && (
              <>
                <div>
                  <Label>Paid By</Label>
                  <Select
                    value={expPaidBy || tripTravellers[0].id}
                    onChange={(e) => setExpPaidBy(e.target.value)}
                  >
                    {tripTravellers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Split Method</Label>
                  <Select
                    value={expSplitMethod}
                    onChange={(e) =>
                      setExpSplitMethod(
                        e.target.value as Expense["split_method"]
                      )
                    }
                  >
                    <option value="equal">Equal Split</option>
                    <option value="custom">Custom Amount</option>
                    <option value="percentage">Percentage (%)</option>
                    <option value="weighted">Weighted Shares</option>
                  </Select>
                </div>
              </>
            )}
          </div>

          {tripTravellers.length > 0 && expSplitMethod !== "equal" && (
            <div className="space-y-2 rounded-xl bg-bg-primary p-3">
              <p className="text-xs font-semibold text-text-secondary">
                {expSplitMethod === "custom"
                  ? `Enter amounts (${trip.currency})`
                  : expSplitMethod === "percentage"
                  ? "Enter percentages (total 100%)"
                  : "Enter share weights"}
              </p>
              {tripTravellers.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-2">
                  <span className="text-sm text-text-primary">{t.name}</span>
                  <Input
                    type="number"
                    step="0.01"
                    className="w-28 h-8"
                    value={customSplits[t.id] || ""}
                    onChange={(e) =>
                      setCustomSplits((prev) => ({
                        ...prev,
                        [t.id]: e.target.value,
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          )}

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

      {/* Partial Payment Dialog */}
      <Dialog
        open={Boolean(payExpense)}
        onClose={() => setPayExpense(null)}
        title="Record Payment"
        maxWidth="sm"
      >
        <form onSubmit={recordPartialPayment} className="space-y-4">
          <div>
            <Label>Payment Amount ({payExpense?.base_currency})</Label>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={payAmt}
              onChange={(e) => setPayAmt(e.target.value)}
            />
          </div>
          <div>
            <Label>Payment Date</Label>
            <Input
              type="date"
              required
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
            />
          </div>
          <div>
            <Label>Method</Label>
            <Input
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPayExpense(null)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Record Payment
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
