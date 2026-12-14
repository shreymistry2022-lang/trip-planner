"use client";

import React, { useState } from "react";
import {
  MapPin,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  ExternalLink,
  Calendar,
} from "lucide-react";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { updateStore, createId } from "@/lib/local-store";
import type { TripDestination } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

export function DestinationsTab({
  tripId,
  userId,
  destinations,
  setDestinations,
}: {
  tripId: string;
  userId: string;
  destinations: TripDestination[];
  setDestinations: React.Dispatch<React.SetStateAction<TripDestination[]>>;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [placeName, setPlaceName] = useState("");
  const [arrivalDate, setArrivalDate] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!country.trim()) return;
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const data: TripDestination = {
        id: createId(),
        trip_id: tripId,
        user_id: userId,
        country: country.trim(),
        city: city.trim(),
        place_name: placeName.trim() || null,
        arrival_date: arrivalDate || null,
        departure_date: departureDate || null,
        address: address.trim() || null,
        notes: notes.trim() || null,
        image_url: null,
        sort_order: destinations.length,
        created_at: nowIso,
        updated_at: nowIso,
      };
      updateStore((prev) => ({
        ...prev,
        destinations: [...prev.destinations, data],
      }));
      setDestinations((prev) => [...prev, data]);
      toast({ title: "Destination added" });
      setOpen(false);
      setCountry("");
      setCity("");
      setPlaceName("");
      setArrivalDate("");
      setDepartureDate("");
      setAddress("");
      setNotes("");
    } finally {
      setSaving(false);
    }
  }

  async function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= destinations.length) return;
    const copy = [...destinations];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    const updated = copy.map((d, idx) => ({ ...d, sort_order: idx }));
    setDestinations(updated);
    const orderMap = new Map(updated.map((d) => [d.id, d.sort_order]));
    updateStore((prev) => ({
      ...prev,
      destinations: prev.destinations.map((d) =>
        orderMap.has(d.id) ? { ...d, sort_order: orderMap.get(d.id)! } : d
      ),
    }));
  }

  async function remove(id: string) {
    updateStore((prev) => ({
      ...prev,
      destinations: prev.destinations.filter((d) => d.id !== id),
    }));
    setDestinations((prev) => prev.filter((d) => d.id !== id));
    toast({ title: "Destination removed" });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-text-primary">
            Trip Destinations ({destinations.length})
          </h3>
          <p className="text-xs text-text-secondary">
            Add unlimited countries, cities, or stops and reorder your route.
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Destination
        </Button>
      </div>

      {destinations.length === 0 ? (
        <EmptyState
          icon={<MapPin className="h-6 w-6" />}
          title="No destinations added yet"
          description="Add the countries and cities on your route to track stay durations and organize your itinerary."
          actionLabel="Add First Destination"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="space-y-3">
          {destinations.map((d, idx) => {
            const stayDays =
              d.arrival_date && d.departure_date
                ? Math.max(
                    0,
                    differenceInCalendarDays(
                      parseISO(d.departure_date),
                      parseISO(d.arrival_date)
                    )
                  )
                : null;
            const mapQuery = encodeURIComponent(
              [d.place_name, d.city, d.country].filter(Boolean).join(", ")
            );

            return (
              <Card key={d.id}>
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-xs font-bold text-accent-primary">
                      {idx + 1}
                    </span>
                    <div>
                      <h4 className="font-semibold text-text-primary">
                        {[d.city, d.country].filter(Boolean).join(", ")}
                        {d.place_name ? ` — ${d.place_name}` : ""}
                      </h4>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                        {(d.arrival_date || d.departure_date) && (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {d.arrival_date || "?"} → {d.departure_date || "?"}
                            {stayDays !== null && ` (${stayDays} nights)`}
                          </span>
                        )}
                        {d.address && <span>{d.address}</span>}
                      </div>
                      {d.notes && (
                        <p className="mt-1 text-xs text-text-secondary">{d.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 self-end sm:self-center">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-border-subtle px-2.5 py-1.5 text-xs font-medium text-accent-primary hover:bg-bg-primary"
                    >
                      Map
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => move(idx, -1)}
                      disabled={idx === 0}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => move(idx, 1)}
                      disabled={idx === destinations.length - 1}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => remove(d.id)}
                      className="text-[#C46B67]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Add Destination"
        maxWidth="md"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Country</Label>
              <Input
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. Japan"
              />
            </div>
            <div>
              <Label>City</Label>
              <Input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Kyoto"
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Place / Neighborhood (Optional)</Label>
              <Input
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                placeholder="e.g. Gion District"
              />
            </div>
            <div>
              <Label>Arrival Date</Label>
              <Input
                type="date"
                value={arrivalDate}
                onChange={(e) => setArrivalDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Departure Date</Label>
              <Input
                type="date"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Address (Optional)</Label>
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Notes (Optional)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Save Destination
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
