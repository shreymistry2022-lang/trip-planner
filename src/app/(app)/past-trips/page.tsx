"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { History, MapPin, Calendar, ArrowRight } from "lucide-react";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { loadStore, getDefaultStore, type LocalStoreData } from "@/lib/local-store";
import { formatCurrency } from "@/lib/utils";
import { roundCurrency, calculateCostPerTraveller } from "@/lib/finance";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

export default function PastTripsPage() {
  const [store, setStore] = useState<LocalStoreData>(() => getDefaultStore());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStore(loadStore());
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="p-6 text-sm text-text-secondary">Loading past trips...</div>;
  }

  const currency = store.profile.default_currency || "USD";
  const pastTrips = store.trips.filter((t) => t.status === "completed");
  const expenses = store.expenses.filter((e) => !e.is_deleted);
  const destinations = store.destinations;

  const pastTripIds = new Set(pastTrips.map((t) => t.id));
  const pastExpenses = expenses.filter(
    (e) =>
      pastTripIds.has(e.trip_id) &&
      e.payment_status !== "cancelled" &&
      e.payment_status !== "refunded"
  );

  const lifetimeSpend = roundCurrency(
    pastExpenses.reduce((s, e) => s + e.base_amount, 0)
  );
  const totalDays = pastTrips.reduce(
    (s, t) =>
      s +
      Math.max(
        1,
        differenceInCalendarDays(parseISO(t.end_date), parseISO(t.start_date)) + 1
      ),
    0
  );
  const countries = new Set(
    destinations
      .filter((d) => pastTripIds.has(d.trip_id))
      .map((d) => d.country.trim())
      .filter(Boolean)
  );
  const avgTripCost =
    pastTrips.length > 0 ? roundCurrency(lifetimeSpend / pastTrips.length) : 0;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs">
        <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
          Past Trips &amp; Travel History
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Review completed adventures, historical expenditure, and travel milestones.
        </p>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-accent-primary">
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase text-text-secondary">Completed Trips</p>
            <p className="mt-1 text-2xl font-bold text-text-primary">
              {pastTrips.length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-accent-primary">
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase text-text-secondary">Countries Recorded</p>
            <p className="mt-1 text-2xl font-bold text-accent-primary">
              {countries.size}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-accent-secondary">
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase text-text-secondary">Total Days Travelled</p>
            <p className="mt-1 text-2xl font-bold text-text-primary">
              {totalDays}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-accent-secondary">
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase text-text-secondary">Avg Cost / Trip</p>
            <p className="mt-1 text-2xl font-bold text-text-primary">
              {formatCurrency(avgTripCost, currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {pastTrips.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title="No completed trips yet"
          description="When you mark a trip as Completed, it appears here with full historical analytics and memories."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pastTrips.map((t) => {
            const tripSpend = roundCurrency(
              pastExpenses
                .filter((e) => e.trip_id === t.id)
                .reduce((s, e) => s + e.base_amount, 0)
            );
            const perPerson = calculateCostPerTraveller(
              tripSpend,
              t.traveller_count
            );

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
                    <Badge variant="default">Completed</Badge>
                  </div>
                  <p className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <Calendar className="h-3.5 w-3.5" />
                    {t.start_date} → {t.end_date}
                  </p>
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-bg-primary p-3 text-xs">
                    <div>
                      <p className="text-text-secondary">Total Spent</p>
                      <p className="font-semibold text-text-primary">
                        {formatCurrency(tripSpend, t.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-text-secondary">Per Traveller</p>
                      <p className="font-semibold text-accent-primary">
                        {formatCurrency(perPerson, t.currency)}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/trips/${t.id}`}
                    className="inline-flex w-full items-center justify-between text-xs font-semibold text-accent-primary hover:underline"
                  >
                    <span>Review Trip &amp; Duplicate</span>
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
