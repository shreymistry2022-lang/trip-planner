"use client";

import React, { Suspense, useState, useEffect } from "react";
import { loadStore, getDefaultStore, type LocalStoreData } from "@/lib/local-store";
import { BookingsClient } from "@/components/bookings/bookings-client";

export default function BookingsPage() {
  const [store, setStore] = useState<LocalStoreData>(() => getDefaultStore());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="p-6 text-sm text-text-secondary">Loading bookings...</div>;
  }

  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-secondary">Loading bookings...</div>}>
      <BookingsClient
        userId={store.profile.id}
        defaultCurrency={store.profile.default_currency || "USD"}
        trips={store.trips.filter((t) => !t.archived_at)}
        initialBookings={store.bookings}
      />
    </Suspense>
  );
}
