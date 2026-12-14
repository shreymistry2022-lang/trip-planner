"use client";

import React, { useState, useEffect } from "react";
import { loadStore, getDefaultStore, type LocalStoreData } from "@/lib/local-store";
import { ChecklistsGlobalClient } from "@/components/checklists/checklists-global-client";

export default function ChecklistsPage() {
  const [store, setStore] = useState<LocalStoreData>(() => getDefaultStore());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="p-6 text-sm text-text-secondary">Loading checklists...</div>;
  }

  return (
    <ChecklistsGlobalClient
      trips={store.trips.filter((t) => !t.archived_at)}
      initialTasks={store.checklistTasks}
    />
  );
}
