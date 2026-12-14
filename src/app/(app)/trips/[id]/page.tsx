"use client";

import React, { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { loadStore, type LocalStoreData } from "@/lib/local-store";
import { TripDetailClient } from "@/components/trips/trip-detail-client";
import { Button } from "@/components/ui/button";

export default function TripDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [store, setStore] = useState<LocalStoreData | null>(null);

  useEffect(() => {
    setStore(loadStore());
  }, [id]);

  if (!store) {
    return (
      <div className="p-6 text-sm text-text-secondary">Loading trip workspace...</div>
    );
  }

  const trip = store.trips.find((t) => t.id === id);
  if (!trip) {
    return (
      <div className="p-8 text-center space-y-3">
        <h2 className="text-lg font-semibold text-text-primary">Trip not found</h2>
        <p className="text-sm text-text-secondary">
          This trip may have been deleted from local browser storage.
        </p>
        <Link href="/trips">
          <Button>Back to My Trips</Button>
        </Link>
      </div>
    );
  }

  const tripMembers = store.tripMembers
    .filter((m) => m.trip_id === id)
    .map((m) => ({
      ...m,
      traveller: store.travellers.find((t) => t.id === m.traveller_id),
    }));

  const tripExpenses = store.expenses.filter(
    (e) => e.trip_id === id && !e.is_deleted
  );
  const expenseIds = new Set(tripExpenses.map((e) => e.id));

  return (
    <Suspense fallback={<div className="p-6 text-sm text-text-secondary">Loading trip workspace...</div>}>
      <TripDetailClient
        userId={store.profile.id}
        initialTrip={trip}
        initialDestinations={store.destinations
          .filter((d) => d.trip_id === id)
          .sort((a, b) => a.sort_order - b.sort_order)}
        initialMembers={tripMembers}
        initialAllTravellers={store.travellers}
        initialTripBudgets={store.tripBudgets.filter((b) => b.trip_id === id)}
        initialExpenses={tripExpenses}
        initialShares={store.expenseShares.filter((s) =>
          expenseIds.has(s.expense_id)
        )}
        initialPayments={store.expensePayments.filter((p) =>
          expenseIds.has(p.expense_id)
        )}
        initialSettlements={store.settlements.filter((s) => s.trip_id === id)}
        initialBookings={store.bookings.filter((b) => b.trip_id === id)}
        initialItineraries={store.itineraries.filter((i) => i.trip_id === id)}
        initialBags={store.bags.filter((b) => b.trip_id === id)}
        initialPackingItems={store.packingItems.filter((p) => p.trip_id === id)}
        initialChecklistTasks={store.checklistTasks.filter(
          (c) => c.trip_id === id
        )}
        initialDocuments={store.documents.filter((d) => d.trip_id === id)}
      />
    </Suspense>
  );
}
