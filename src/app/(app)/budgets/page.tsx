"use client";

import React, { Suspense, useState, useEffect } from "react";
import { loadStore, getDefaultStore, type LocalStoreData } from "@/lib/local-store";
import { BudgetsClient } from "@/components/budgets/budgets-client";

export default function BudgetsPage() {
  const [store, setStore] = useState<LocalStoreData>(() => getDefaultStore());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="p-6 text-sm text-text-secondary">Loading budgets...</div>;
  }

  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-secondary">Loading budgets...</div>}>
      <BudgetsClient
        userId={store.profile.id}
        defaultCurrency={store.profile.default_currency || "USD"}
        initialBudgets={store.monthlyBudgets}
        trips={store.trips.filter((t) => !t.archived_at)}
        initialExpenses={store.expenses.filter((e) => !e.is_deleted)}
        bookings={store.bookings}
        travellers={store.travellers}
      />
    </Suspense>
  );
}
