"use client";

import React, { useState, useEffect } from "react";
import { loadStore, getDefaultStore, type LocalStoreData } from "@/lib/local-store";
import { CalendarClient } from "@/components/calendar/calendar-client";

export default function CalendarPage() {
  const [store, setStore] = useState<LocalStoreData>(() => getDefaultStore());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="p-6 text-sm text-text-secondary">Loading calendar...</div>;
  }

  return (
    <CalendarClient
      trips={store.trips.filter((t) => !t.archived_at)}
      bookings={store.bookings}
      itineraries={store.itineraries}
      tasks={store.checklistTasks}
    />
  );
}
