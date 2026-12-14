"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { Luggage, Search, ArrowRight, CheckSquare, Square } from "lucide-react";
import { updateStore } from "@/lib/local-store";
import type { PackingItem, TravelBag, Trip, TravellerProfile } from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export function PackingGlobalClient({
  trips,
  bags,
  initialItems,
  travellers,
  initialQuery,
  initialTripId,
}: {
  trips: Trip[];
  bags: TravelBag[];
  initialItems: PackingItem[];
  travellers: TravellerProfile[];
  initialQuery?: string;
  initialTripId?: string;
}) {
  const [items, setItems] = useState<PackingItem[]>(initialItems);
  const [query, setQuery] = useState(initialQuery || "");
  const [tripFilter, setTripFilter] = useState(initialTripId || "all");

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
    if (initialTripId) setTripFilter(initialTripId);
  }, [initialQuery, initialTripId]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (tripFilter !== "all" && item.trip_id !== tripFilter) return false;
      if (query.trim()) {
        return item.item_name.toLowerCase().includes(query.toLowerCase());
      }
      return true;
    });
  }, [items, tripFilter, query]);

  async function togglePacked(item: PackingItem) {
    const next = !item.is_packed;
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_packed: next } : i))
    );
    updateStore((prev) => ({
      ...prev,
      packingItems: prev.packingItems.map((i) =>
        i.id === item.id ? { ...i, is_packed: next } : i
      ),
    }));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
          Packing Lists &amp; Where&apos;s My Item?
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Search across all trips, travellers, and bags to instantly locate any packed item.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Where's my item? Search e.g. Passport, Charger, Sunscreen..."
            className="pl-9"
          />
        </div>
        <Select value={tripFilter} onChange={(e) => setTripFilter(e.target.value)}>
          <option value="all">All Trips</option>
          {trips.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Luggage className="h-6 w-6" />}
          title="No packing items found"
          description="Open a trip to create bags and add packing items for each traveller."
          secondaryAction={
            trips[0] ? (
              <Link href={`/trips/${trips[0].id}?tab=packing`}>
                <Button>Go to Trip Packing</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const trip = trips.find((t) => t.id === item.trip_id);
            const traveller = travellers.find((t) => t.id === item.traveller_id);
            const bag = bags.find((b) => b.id === item.bag_id);

            return (
              <Card key={item.id}>
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => togglePacked(item)}
                      className="text-accent-primary cursor-pointer"
                    >
                      {item.is_packed ? (
                        <CheckSquare className="h-5 w-5 text-[#43876E]" />
                      ) : (
                        <Square className="h-5 w-5 text-[#9BA3AA]" />
                      )}
                    </button>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-text-primary">
                          {item.item_name} × {item.quantity}
                        </span>
                        <Badge variant="outline">{item.category_name}</Badge>
                        <Badge variant={item.is_packed ? "success" : "warning"}>
                          {item.is_packed ? "Packed" : "Unpacked"}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-text-secondary">
                        Traveller: <strong className="text-text-primary">{traveller?.name || "Unassigned"}</strong> •
                        Bag: <strong className="text-text-primary">{bag?.name || "Unassigned"}</strong>
                        {trip ? ` • ${trip.name}` : ""}
                      </p>
                    </div>
                  </div>
                  {trip && (
                    <Link
                      href={`/trips/${trip.id}?tab=packing`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent-primary hover:underline"
                    >
                      Manage in trip
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
