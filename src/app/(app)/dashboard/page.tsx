"use client";

import React, { useState, useEffect } from "react";
import { loadStore, getDefaultStore, type LocalStoreData } from "@/lib/local-store";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export default function DashboardPage() {
  const [store, setStore] = useState<LocalStoreData>(() => getDefaultStore());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="p-6 text-sm text-text-secondary">Loading dashboard...</div>
    );
  }

  const fullName = store.profile.full_name || "Traveller";
  const firstName = fullName.split(" ")[0] || "Traveller";

  return (
    <DashboardClient
      userId={store.profile.id}
      firstName={firstName}
      currency={store.profile.default_currency || "USD"}
      trips={store.trips}
      destinations={store.destinations}
      travellers={store.travellers}
      monthlyBudgets={store.monthlyBudgets}
      expenses={store.expenses}
      expenseShares={store.expenseShares}
      bookings={store.bookings}
      packingItems={store.packingItems}
      goals={store.goals}
      activityLogs={store.activityLogs}
      initialHiddenWidgets={store.profile.dashboard_layout?.hiddenWidgets ?? []}
    />
  );
}
