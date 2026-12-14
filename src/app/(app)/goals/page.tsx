"use client";

import React, { Suspense, useState, useEffect } from "react";
import { loadStore, getDefaultStore, type LocalStoreData } from "@/lib/local-store";
import { GoalsClient } from "@/components/goals/goals-client";

export default function GoalsPage() {
  const [store, setStore] = useState<LocalStoreData>(() => getDefaultStore());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="p-6 text-sm text-text-secondary">Loading travel goals...</div>;
  }

  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-secondary">Loading travel goals...</div>}>
      <GoalsClient
        userId={store.profile.id}
        defaultCurrency={store.profile.default_currency || "USD"}
        initialGoals={store.goals}
      />
    </Suspense>
  );
}
