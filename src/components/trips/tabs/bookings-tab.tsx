"use client";

import React, { useState } from "react";
import { Plane, Plus, Trash2, ExternalLink } from "lucide-react";
import { updateStore, createId, appendActivity } from "@/lib/local-store";
import { formatCurrency } from "@/lib/utils";
import { roundCurrency } from "@/lib/finance";
import { BOOKING_CATEGORIES, BOOKING_STATUSES } from "@/lib/constants";
import type { Booking, Trip } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

export function BookingsTab({
  trip,
  userId,
  bookings,
  setBookings,
}: {
  trip: Trip;
  userId: string;
  bookings: Booking[];
  setBookings: React.Dispatch<React.SetStateAction<Booking[]>>;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [category, setCategory] = useState<Booking["category"]>("flights");
  const [status, setStatus] = useState<Booking["status"]>("booked");
  const [title, setTitle] = useState("");
  const [provider, setProvider] = useState("");
  const [refCode, setRefCode] = useState("");
  const [bookingUrl, setBookingUrl] = useState("");
  const [startDt, setStartDt] = useState("");
  const [endDt, setEndDt] = useState("");
  const [locFrom, setLocFrom] = useState("");
  const [locTo, setLocTo] = useState("");
  const [totalPrice, setTotalPrice] = useState("0");
  const [depositPaid, setDepositPaid] = useState("0");
  const [notes, setNotes] = useState("");

  const filtered =
    categoryFilter === "all"
      ? bookings
      : bookings.filter((b) => b.category === categoryFilter);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const data: Booking = {
        id: createId(),
        trip_id: trip.id,
        user_id: userId,
        category,
        status,
        title: title.trim(),
        provider: provider.trim() || null,
        reference_code: refCode.trim() || null,
        booking_url: bookingUrl.trim() || null,
        start_datetime: startDt ? new Date(startDt).toISOString() : null,
        end_datetime: endDt ? new Date(endDt).toISOString() : null,
        location_from: locFrom.trim() || null,
        location_to: locTo.trim() || null,
        address: null,
        total_price: parseFloat(totalPrice) || 0,
        deposit_paid: parseFloat(depositPaid) || 0,
        currency: trip.currency,
        travellers_text: null,
        details_json: {},
        notes: notes.trim() || null,
        is_selected_option: true,
        created_at: nowIso,
        updated_at: nowIso,
      };
      updateStore((prev) =>
        appendActivity(
          { ...prev, bookings: [data, ...prev.bookings] },
          `Added booking "${data.title}"`,
          "booking",
          trip.id,
          "created"
        )
      );
      setBookings((prev) => [data, ...prev]);
      toast({ title: "Booking saved" });
      setOpen(false);
      setTitle("");
      setProvider("");
      setRefCode("");
      setTotalPrice("0");
      setDepositPaid("0");
      setNotes("");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id: string, nextStatus: Booking["status"]) {
    updateStore((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === id ? { ...b, status: nextStatus } : b
      ),
    }));
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: nextStatus } : b))
    );
    toast({ title: "Booking status updated" });
  }

  async function remove(id: string) {
    updateStore((prev) => ({
      ...prev,
      bookings: prev.bookings.filter((b) => b.id !== id),
    }));
    setBookings((prev) => prev.filter((b) => b.id !== id));
    toast({ title: "Booking deleted" });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-text-primary">
            Bookings &amp; Reservations ({bookings.length})
          </h3>
          <p className="text-xs text-text-secondary">
            Track flights, hotels, trains, car rentals, tours, and research options.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-44"
          >
            <option value="all">All Categories</option>
            {BOOKING_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Booking
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Plane className="h-6 w-6" />}
          title="No bookings yet"
          description="Keep all flight references, hotel confirmations, and reservation research organized in one place."
          actionLabel="Add Booking"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const outstanding = roundCurrency(
              Math.max(0, b.total_price - b.deposit_paid)
            );
            return (
              <Card key={b.id}>
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-text-primary">
                        {b.title}
                      </span>
                      <Badge variant="teal">
                        {BOOKING_CATEGORIES.find((c) => c.value === b.category)
                          ?.label || b.category}
                      </Badge>
                      {b.reference_code && (
                        <Badge variant="outline">Ref: {b.reference_code}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-text-secondary">
                      {b.provider ? `${b.provider} • ` : ""}
                      {b.location_from && b.location_to
                        ? `${b.location_from} → ${b.location_to} • `
                        : ""}
                      {b.start_datetime
                        ? b.start_datetime.slice(0, 10)
                        : "Date TBD"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 self-end sm:self-center">
                    <div className="text-right">
                      <p className="text-sm font-semibold text-text-primary">
                        {formatCurrency(b.total_price, b.currency)}
                      </p>
                      {outstanding > 0 && (
                        <p className="text-[11px] text-[#C46B67]">
                          Outstanding:{" "}
                          {formatCurrency(outstanding, b.currency)}
                        </p>
                      )}
                    </div>
                    <Select
                      value={b.status}
                      onChange={(e) =>
                        updateStatus(
                          b.id,
                          e.target.value as Booking["status"]
                        )
                      }
                      className="h-8 w-36 text-xs"
                    >
                      {BOOKING_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </Select>
                    {b.booking_url && (
                      <a
                        href={b.booking_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-border-subtle p-1.5 text-accent-primary hover:bg-bg-primary"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => remove(b.id)}
                      className="rounded p-1.5 text-text-secondary hover:text-[#C46B67] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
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
        title="Add Booking or Reservation"
        maxWidth="lg"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Category</Label>
              <Select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as Booking["category"])
                }
              >
                {BOOKING_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select
                value={status}
                onChange={(e) => setStatus(e.target.value as Booking["status"])}
              >
                {BOOKING_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label>Title</Label>
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Flight JFK → LHR or Hotel Artemide"
              />
            </div>
            <div>
              <Label>Provider / Airline / Property</Label>
              <Input
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
              />
            </div>
            <div>
              <Label>Booking Reference</Label>
              <Input
                value={refCode}
                onChange={(e) => setRefCode(e.target.value)}
              />
            </div>
            <div>
              <Label>Check-in / Departure</Label>
              <Input
                type="datetime-local"
                value={startDt}
                onChange={(e) => setStartDt(e.target.value)}
              />
            </div>
            <div>
              <Label>Check-out / Arrival</Label>
              <Input
                type="datetime-local"
                value={endDt}
                onChange={(e) => setEndDt(e.target.value)}
              />
            </div>
            <div>
              <Label>From / Location</Label>
              <Input
                value={locFrom}
                onChange={(e) => setLocFrom(e.target.value)}
              />
            </div>
            <div>
              <Label>To (Optional)</Label>
              <Input
                value={locTo}
                onChange={(e) => setLocTo(e.target.value)}
              />
            </div>
            <div>
              <Label>Total Price ({trip.currency})</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={totalPrice}
                onChange={(e) => setTotalPrice(e.target.value)}
              />
            </div>
            <div>
              <Label>Deposit Paid ({trip.currency})</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={depositPaid}
                onChange={(e) => setDepositPaid(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Booking URL (Optional)</Label>
              <Input
                value={bookingUrl}
                onChange={(e) => setBookingUrl(e.target.value)}
                placeholder="https://..."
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
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Save Booking
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
