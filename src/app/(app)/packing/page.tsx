"use client";

import React, { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { loadStore, getDefaultStore, type LocalStoreData } from "@/lib/local-store";
import { PackingGlobalClient } from "@/components/packing/packing-global-client";

function PackingInner() {
  const searchParams = useSearchParams();
  const [store, setStore] = useState<LocalStoreData>(() => getDefaultStore());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="p-6 text-sm text-text-secondary">Loading packing lists...</div>;
  }

  return (
    <PackingGlobalClient
      trips={store.trips.filter((t) => !t.archived_at)}
      bags={store.bags}
      initialItems={store.packingItems}
      travellers={store.travellers}
      initialQuery={searchParams.get("q") || undefined}
      initialTripId={searchParams.get("trip") || undefined}
    />
  );
}

export default function PackingPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-secondary">Loading packing lists...</div>}>
      <PackingInner />
    </Suspense>
  );
}
