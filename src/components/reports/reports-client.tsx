"use client";

import React, { useState, useMemo } from "react";
import { Download, Printer, BarChart3 } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { format } from "date-fns";
import { formatCurrency } from "@/lib/utils";
import { roundCurrency, calculateCostPerTraveller } from "@/lib/finance";
import { useColorTheme } from "@/components/ui/theme-provider";
import type { Trip, Expense, Booking } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";

export function ReportsClient({
  currency,
  trips,
  expenses,
  bookings,
}: {
  currency: string;
  trips: Trip[];
  expenses: Expense[];
  bookings: Booking[];
}) {
  const [tripFilter, setTripFilter] = useState("all");
  const { theme } = useColorTheme();

  const validExpenses = useMemo(
    () =>
      expenses.filter(
        (e) =>
          !e.is_deleted &&
          e.payment_status !== "cancelled" &&
          e.payment_status !== "refunded" &&
          (tripFilter === "all" || e.trip_id === tripFilter)
      ),
    [expenses, tripFilter]
  );

  const totalSpent = roundCurrency(
    validExpenses.reduce((s, e) => s + e.base_amount, 0)
  );
  const totalPaid = roundCurrency(
    validExpenses
      .filter((e) => e.payment_status === "paid")
      .reduce((s, e) => s + e.base_amount, 0)
  );
  const unpaidBookings = roundCurrency(
    bookings
      .filter(
        (b) =>
          b.status !== "cancelled" &&
          (tripFilter === "all" || b.trip_id === tripFilter)
      )
      .reduce((s, b) => s + Math.max(0, b.total_price - b.deposit_paid), 0)
  );

  const avgTripCost =
    trips.length > 0 ? roundCurrency(totalSpent / trips.length) : 0;

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of validExpenses) {
      map.set(
        e.category_name,
        roundCurrency((map.get(e.category_name) ?? 0) + e.base_amount)
      );
    }
    return Array.from(map.entries())
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [validExpenses]);

  const byTrip = useMemo(() => {
    return trips.map((t) => {
      const actual = roundCurrency(
        validExpenses
          .filter((e) => e.trip_id === t.id)
          .reduce((s, e) => s + e.base_amount, 0)
      );
      return {
        id: t.id,
        name: t.name,
        budget: t.estimated_budget,
        actual,
        perPerson: calculateCostPerTraveller(actual, t.traveller_count),
      };
    });
  }, [trips, validExpenses]);

  function exportCsv() {
    const headers = ["Trip", "Budget", "Actual", "Cost Per Traveller"];
    const rows = byTrip.map((r) =>
      [`"${r.name.replace(/"/g, '""')}"`, r.budget, r.actual, r.perPerson].join(
        ","
      )
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `trip-planner-report-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
            Reports &amp; Insights
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Real-time analytics generated from your recorded trips, budgets, and expenses.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <Select
            value={tripFilter}
            onChange={(e) => setTripFilter(e.target.value)}
            className="w-44"
          >
            <option value="all">All Trips</option>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
          <Button variant="outline" onClick={exportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print / PDF
          </Button>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-text-secondary">Total Spending</p>
            <p className="mt-1 text-2xl font-bold text-text-primary">
              {formatCurrency(totalSpent, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-text-secondary">Paid Expenses</p>
            <p className="mt-1 text-2xl font-bold text-[#43876E]">
              {formatCurrency(totalPaid, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-text-secondary">Unpaid Booking Balances</p>
            <p className="mt-1 text-2xl font-bold text-[#D39A4F]">
              {formatCurrency(unpaidBookings, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-text-secondary">Avg Cost / Trip</p>
            <p className="mt-1 text-2xl font-bold text-accent-primary">
              {formatCurrency(avgTripCost, currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {validExpenses.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title="No spending data to report yet"
          description="Record expenses on your trips to view category breakdowns, budget vs actual comparisons, and per-traveller analytics."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Spending by Category</CardTitle>
              <CardDescription>Breakdown across expense categories</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byCategory.slice(0, 8)} layout="vertical">
                  <XAxis type="number" stroke={theme.textSecondary} fontSize={12} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                    stroke={theme.textSecondary}
                    fontSize={11}
                  />
                  <Tooltip
                    formatter={(v) => formatCurrency(Number(v ?? 0), currency)}
                  />
                  <Bar dataKey="amount" fill={theme.accentPrimary} radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Budget vs Actual by Trip</CardTitle>
              <CardDescription>Compare estimated trip budgets to actual spending</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-subtle text-left text-xs font-semibold uppercase text-text-secondary">
                    <th className="py-2 pr-3">Trip</th>
                    <th className="py-2 pr-3 text-right">Budget</th>
                    <th className="py-2 pr-3 text-right">Actual</th>
                    <th className="py-2 text-right">Per Person</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7EAE8]">
                  {byTrip.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-3 font-medium text-text-primary">
                        {r.name}
                      </td>
                      <td className="py-2.5 pr-3 text-right text-text-secondary">
                        {formatCurrency(r.budget, currency)}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold text-text-primary">
                        {formatCurrency(r.actual, currency)}
                      </td>
                      <td className="py-2.5 text-right text-accent-primary">
                        {formatCurrency(r.perPerson, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
