"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  MapPin,
  Plane,
  Receipt,
  Luggage,
  Target,
  X,
} from "lucide-react";
import { loadStore } from "@/lib/local-store";

interface SearchResult {
  id: string;
  type: "trip" | "booking" | "expense" | "packing" | "goal";
  title: string;
  subtitle: string;
  href: string;
}

export function GlobalSearchDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults([]);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !query.trim()) {
      setResults([]);
      return;
    }
    const q = query.trim().toLowerCase();
    const store = loadStore();
    const items: SearchResult[] = [];

    store.trips
      .filter(
        (t) =>
          !t.archived_at &&
          (t.name.toLowerCase().includes(q) ||
            t.main_destination.toLowerCase().includes(q))
      )
      .slice(0, 4)
      .forEach((t) =>
        items.push({
          id: `trip-${t.id}`,
          type: "trip",
          title: t.name,
          subtitle: `Trip • ${t.main_destination}`,
          href: `/trips/${t.id}`,
        })
      );

    store.bookings
      .filter((b) => b.title.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((b) =>
        items.push({
          id: `booking-${b.id}`,
          type: "booking",
          title: b.title,
          subtitle: `Booking • ${b.category}`,
          href: `/trips/${b.trip_id}?tab=bookings`,
        })
      );

    store.expenses
      .filter((e) => !e.is_deleted && e.title.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((e) =>
        items.push({
          id: `expense-${e.id}`,
          type: "expense",
          title: e.title,
          subtitle: `Expense • ${e.category_name}`,
          href: `/trips/${e.trip_id}?tab=expenses`,
        })
      );

    store.packingItems
      .filter((p) => p.item_name.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) =>
        items.push({
          id: `packing-${p.id}`,
          type: "packing",
          title: p.item_name,
          subtitle: `Packing • ${p.category_name}`,
          href: `/packing?trip=${p.trip_id}&q=${encodeURIComponent(p.item_name)}`,
        })
      );

    store.goals
      .filter(
        (g) =>
          g.destination.toLowerCase().includes(q) ||
          g.country.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((g) =>
        items.push({
          id: `goal-${g.id}`,
          type: "goal",
          title: g.destination,
          subtitle: `Travel Goal • ${g.country}`,
          href: `/goals`,
        })
      );

    setResults(items);
  }, [query, open]);

  if (!open) return null;

  const iconFor = (type: SearchResult["type"]) => {
    switch (type) {
      case "trip":
        return <MapPin className="h-4 w-4 text-accent-primary" />;
      case "booking":
        return <Plane className="h-4 w-4 text-accent-primary" />;
      case "expense":
        return <Receipt className="h-4 w-4 text-[#D18A70]" />;
      case "packing":
        return <Luggage className="h-4 w-4 text-accent-primary" />;
      case "goal":
        return <Target className="h-4 w-4 text-[#D18A70]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#202B35]/35 pt-[12vh] px-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-xl">
        <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3">
          <Search className="h-4 w-4 text-text-secondary" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search trips, bookings, expenses, packing items, goals..."
            className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-[#9BA3AA] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-text-secondary hover:bg-[#F1F4F2] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {!query.trim() ? (
            <p className="px-3 py-6 text-center text-xs text-text-secondary">
              Type to search across your trips, bookings, expenses, packing
              items, and goals.
            </p>
          ) : results.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-text-secondary">
              No matching records found for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <div className="space-y-1">
              {results.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    router.push(r.href);
                    onClose();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-bg-primary transition-colors cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft">
                    {iconFor(r.type)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-text-primary">
                      {r.title}
                    </p>
                    <p className="truncate text-xs text-text-secondary">
                      {r.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
