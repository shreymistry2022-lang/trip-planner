"use client";

import React, { useState, useEffect } from "react";
import { loadStore, getDefaultStore, type LocalStoreData } from "@/lib/local-store";
import { ReportsClient } from "@/components/reports/reports-client";

export default function ReportsPage() {
  const [store, setStore] = useState<LocalStoreData>(() => getDefaultStore());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="p-6 text-sm text-text-secondary">Loading reports...</div>;
  }

  return (
    <ReportsClient
      currency={store.profile.default_currency || "USD"}
      trips={store.trips.filter((t) => !t.archived_at)}
      expenses={store.expenses.filter((e) => !e.is_deleted)}
      bookings={store.bookings}
    />
  );
}
