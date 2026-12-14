"use client";

import React, { useState, useEffect } from "react";
import { loadStore, getDefaultStore, type LocalStoreData } from "@/lib/local-store";
import { DocumentsClient } from "@/components/documents/documents-client";

export default function DocumentsPage() {
  const [store, setStore] = useState<LocalStoreData>(() => getDefaultStore());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="p-6 text-sm text-text-secondary">Loading documents...</div>;
  }

  return (
    <DocumentsClient
      userId={store.profile.id}
      trips={store.trips.filter((t) => !t.archived_at)}
      initialDocs={store.documents}
    />
  );
}
