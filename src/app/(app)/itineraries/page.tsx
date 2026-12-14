"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ListTodo, Calendar, ArrowRight, MapPin } from "lucide-react";
import { loadStore, getDefaultStore, type LocalStoreData } from "@/lib/local-store";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export default function ItinerariesPage() {
  const [store, setStore] = useState<LocalStoreData>(() => getDefaultStore());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="p-6 text-sm text-text-secondary">Loading itineraries...</div>;
  }

  const trips = store.trips.filter((t) => !t.archived_at);
  const items = store.itineraries;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
          Itineraries
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Select a trip to build or review its day-by-day schedule.
        </p>
      </div>

      {trips.length === 0 ? (
        <EmptyState
          icon={<ListTodo className="h-6 w-6" />}
          title="No trips to plan itineraries for"
          description="Create a trip first, then add daily activities, timelines, and linked reservations."
          secondaryAction={
            <Link href="/trips?new=1">
              <Button>Plan a Trip</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {trips.map((t) => {
            const tripItems = items.filter((i) => i.trip_id === t.id);
            const completed = tripItems.filter((i) => i.is_completed).length;
            return (
              <Card key={t.id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-text-primary">{t.name}</h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-text-secondary">
                        <MapPin className="h-3.5 w-3.5 text-accent-primary" />
                        {t.main_destination}
                      </p>
                    </div>
                    <Badge variant="teal">{tripItems.length} activities</Badge>
                  </div>
                  <p className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <Calendar className="h-3.5 w-3.5" />
                    {t.start_date} → {t.end_date} ({completed} completed)
                  </p>
                  <Link
                    href={`/trips/${t.id}?tab=itinerary`}
                    className="inline-flex w-full items-center justify-between rounded-xl bg-accent-soft px-3.5 py-2 text-xs font-semibold text-accent-primary hover:bg-[#D7E8E4]"
                  >
                    <span>Open Daily Itinerary</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
