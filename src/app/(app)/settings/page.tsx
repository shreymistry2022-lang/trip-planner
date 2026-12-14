"use client";

import React, { useState, useEffect } from "react";
import { loadStore, getDefaultStore, type LocalStoreData } from "@/lib/local-store";
import { SettingsClient } from "@/components/settings/settings-client";

export default function SettingsPage() {
  const [store, setStore] = useState<LocalStoreData>(() => getDefaultStore());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="p-6 text-sm text-text-secondary">Loading settings...</div>;
  }

  return (
    <SettingsClient
      userId={store.profile.id}
      initialProfile={store.profile}
      initialTravellers={store.travellers}
    />
  );
}
