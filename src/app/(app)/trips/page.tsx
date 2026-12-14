"use client";

import React, { Suspense, useState, useEffect } from "react";
import { loadStore, getDefaultStore, type LocalStoreData } from "@/lib/local-store";
import { TripsClient } from "@/components/trips/trips-client";

export default function TripsPage() {
  const [store, setStore] = useState<LocalStoreData>(() => getDefaultStore());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="p-6 text-sm text-text-secondary">Loading trips...</div>;
  }

  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-secondary">Loading trips...</div>}>
      <TripsClient
        userId={store.profile.id}
        defaultCurrency={store.profile.default_currency || "USD"}
        initialTrips={store.trips}
        expenses={store.expenses}
      />
    </Suspense>
  );
}
