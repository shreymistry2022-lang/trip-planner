"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Plus,
  Search,
  MapPin,
  Calendar,
  Users,
  ArrowRight,
  Compass,
} from "lucide-react";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { formatCurrency } from "@/lib/utils";
import { roundCurrency } from "@/lib/finance";
import type { Trip, Expense } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { TripFormDialog } from "./trip-form-dialog";

const STATUS_FILTERS = [
  { id: "all", label: "All Trips" },
  { id: "planning", label: "Planning" },
  { id: "upcoming", label: "Upcoming" },
  { id: "ongoing", label: "Ongoing" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
] as const;

export function TripsClient({
  userId,
  defaultCurrency,
  initialTrips,
  expenses,
}: {
  userId: string;
  defaultCurrency: string;
  initialTrips: Trip[];
  expenses: Expense[];
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [trips, setTrips] = useState<Trip[]>(initialTrips);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setCreateOpen(true);
    }
  }, [searchParams]);

  const filteredTrips = useMemo(() => {
    return trips.filter((t) => {
      if (t.archived_at) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.name.toLowerCase().includes(q) ||
          t.main_destination.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [trips, statusFilter, search]);

  const statusBadgeVariant = (status: Trip["status"]) => {
    switch (status) {
      case "upcoming":
        return "teal";
      case "ongoing":
        return "success";
      case "completed":
        return "default";
      case "cancelled":
        return "danger";
      default:
        return "warning";
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
            My Trips
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Plan unlimited future trips, manage ongoing journeys, and review past adventures.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Plan a Trip
        </Button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === f.id
                  ? "bg-accent-primary text-white shadow-xs"
                  : "bg-surface border border-border-subtle text-text-secondary hover:text-text-primary"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter trips..."
            className="pl-9"
          />
        </div>
      </div>

      {/* Trips Grid */}
      {filteredTrips.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-6 w-6" />}
          title="No trips found"
          description={
            statusFilter === "all" && !search
              ? "You haven't planned any trips yet. Create your first trip to start organizing destinations, budgets, and bookings."
              : "Try adjusting your status filter or search query."
          }
          actionLabel="Plan a Trip"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTrips.map((trip) => {
            const spent = roundCurrency(
              expenses
                .filter(
                  (e) =>
                    e.trip_id === trip.id &&
                    !e.is_deleted &&
                    e.payment_status !== "cancelled" &&
                    e.payment_status !== "refunded"
                )
                .reduce((s, e) => s + e.base_amount, 0)
            );
            const nights = Math.max(
              0,
              differenceInCalendarDays(
                parseISO(trip.end_date),
                parseISO(trip.start_date)
              )
            );

            return (
              <Card
                key={trip.id}
                className="overflow-hidden flex flex-col justify-between hover:border-accent-primary/40 transition-colors"
              >
                <div>
                  {trip.cover_image_url ? (
                    <div className="h-36 w-full overflow-hidden bg-accent-soft">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={trip.cover_image_url}
                        alt={trip.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="h-24 w-full bg-accent-soft px-5 pt-4 flex items-start justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-accent-primary">
                        {trip.trip_type.replace("_", " ")}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {trip.is_demo && (
                          <Badge variant="terracotta">Demo</Badge>
                        )}
                        <Badge variant={statusBadgeVariant(trip.status)}>
                          {trip.status}
                        </Badge>
                      </div>
                    </div>
                  )}

                  <CardContent className="p-5 space-y-3">
                    {trip.cover_image_url && (
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-accent-primary">
                          {trip.trip_type.replace("_", " ")}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {trip.is_demo && (
                            <Badge variant="terracotta">Demo</Badge>
                          )}
                          <Badge variant={statusBadgeVariant(trip.status)}>
                            {trip.status}
                          </Badge>
                        </div>
                      </div>
                    )}

                    <div>
                      <h3 className="text-lg font-semibold text-text-primary line-clamp-1">
                        {trip.name}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-text-secondary">
                        <MapPin className="h-3.5 w-3.5 text-accent-primary" />
                        {trip.main_destination}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-text-secondary">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {format(parseISO(trip.start_date), "MMM d")} –{" "}
                        {format(parseISO(trip.end_date), "MMM d, yyyy")} ({nights}n)
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {trip.traveller_count}
                      </span>
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-text-secondary">Spent</span>
                        <span className="font-semibold text-text-primary">
                          {formatCurrency(spent, trip.currency)} /{" "}
                          {formatCurrency(trip.estimated_budget, trip.currency)}
                        </span>
                      </div>
                      <ProgressBar
                        value={spent}
                        max={trip.estimated_budget || 1}
                        variant={
                          spent > trip.estimated_budget &&
                          trip.estimated_budget > 0
                            ? "danger"
                            : "teal"
                        }
                      />
                    </div>
                  </CardContent>
                </div>

                <div className="border-t border-border-subtle px-5 py-3 bg-bg-primary/60">
                  <Link
                    href={`/trips/${trip.id}`}
                    className="inline-flex w-full items-center justify-between text-xs font-semibold text-accent-primary hover:underline"
                  >
                    <span>Open Trip Workspace</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <TripFormDialog
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          if (searchParams.get("new")) router.replace("/trips");
        }}
        userId={userId}
        defaultCurrency={defaultCurrency}
        onSaved={(newTrip) => {
          setTrips((prev) => [newTrip, ...prev]);
          router.push(`/trips/${newTrip.id}`);
        }}
      />
    </div>
  );
}
