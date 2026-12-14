"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Plane, Plus, Search, ExternalLink, Trash2 } from "lucide-react";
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

export function BookingsClient({
  userId,
  defaultCurrency,
  trips,
  initialBookings,
}: {
  userId: string;
  defaultCurrency: string;
  trips: Trip[];
  initialBookings: Booking[];
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [tripFilter, setTripFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [tripId, setTripId] = useState(trips[0]?.id || "");
  const [category, setCategory] = useState<Booking["category"]>("flights");
  const [status, setStatus] = useState<Booking["status"]>("booked");
  const [title, setTitle] = useState("");
  const [provider, setProvider] = useState("");
  const [refCode, setRefCode] = useState("");
  const [startDt, setStartDt] = useState("");
  const [totalPrice, setTotalPrice] = useState("0");
  const [depositPaid, setDepositPaid] = useState("0");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (searchParams.get("new") === "1") setOpen(true);
  }, [searchParams]);

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (catFilter !== "all" && b.category !== catFilter) return false;
      if (tripFilter !== "all" && b.trip_id !== tripFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          b.title.toLowerCase().includes(q) ||
          (b.provider || "").toLowerCase().includes(q) ||
          (b.reference_code || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [bookings, catFilter, tripFilter, search]);

  const confirmedCount = bookings.filter(
    (b) => b.status === "booked" || b.status === "paid" || b.status === "reserved"
  ).length;
  const totalOutstanding = roundCurrency(
    bookings
      .filter((b) => b.status !== "cancelled")
      .reduce((s, b) => s + Math.max(0, b.total_price - b.deposit_paid), 0)
  );

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!tripId || !title.trim()) return;
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const data: Booking = {
        id: createId(),
        trip_id: tripId,
        user_id: userId,
        category,
        status,
        title: title.trim(),
        provider: provider.trim() || null,
        reference_code: refCode.trim() || null,
        booking_url: null,
        start_datetime: startDt ? new Date(startDt).toISOString() : null,
        end_datetime: null,
        location_from: null,
        location_to: null,
        address: null,
        total_price: parseFloat(totalPrice) || 0,
        deposit_paid: parseFloat(depositPaid) || 0,
        currency: defaultCurrency,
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
          tripId,
          "created"
        )
      );
      setBookings((prev) => [data, ...prev]);
      toast({ title: "Booking added" });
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

  async function remove(id: string) {
    updateStore((prev) => ({
      ...prev,
      bookings: prev.bookings.filter((b) => b.id !== id),
    }));
    setBookings((prev) => prev.filter((b) => b.id !== id));
    toast({ title: "Booking deleted" });
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
            Bookings &amp; Reservations
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Organize flights, accommodation, transport, and reservations across all trips.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Booking
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-l-4 border-l-accent-primary">
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase text-text-secondary">
              Total Reservations
            </p>
            <p className="mt-1 text-2xl font-bold text-text-primary">
              {bookings.length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-accent-primary">
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase text-text-secondary">
              Confirmed / Booked
            </p>
            <p className="mt-1 text-2xl font-bold text-accent-primary">
              {confirmedCount}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-accent-secondary">
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase text-text-secondary">
              Outstanding Balance
            </p>
            <p className="mt-1 text-2xl font-bold text-[#C46B67]">
              {formatCurrency(totalOutstanding, defaultCurrency)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bookings or reference..."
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
        <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="all">All Categories</option>
          {BOOKING_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Plane className="h-6 w-6" />}
          title="No bookings found"
          description="Track your flights, hotels, trains, and tours in one organized place."
          actionLabel="Add Booking"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const tripObj = trips.find((t) => t.id === b.trip_id);
            const outstanding = roundCurrency(
              Math.max(0, b.total_price - b.deposit_paid)
            );
            return (
              <Card key={b.id}>
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-text-primary">
                        {b.title}
                      </span>
                      <Badge variant="teal">
                        {BOOKING_CATEGORIES.find((c) => c.value === b.category)
                          ?.label || b.category}
                      </Badge>
                      <Badge variant="outline">
                        {b.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-text-secondary">
                      {tripObj ? (
                        <Link
                          href={`/trips/${tripObj.id}?tab=bookings`}
                          className="text-accent-primary hover:underline font-medium"
                        >
                          {tripObj.name}
                        </Link>
                      ) : (
                        "Trip"
                      )}
                      {b.provider ? ` • ${b.provider}` : ""}
                      {b.reference_code ? ` • Ref: ${b.reference_code}` : ""}
                      {b.start_datetime ? ` • ${b.start_datetime.slice(0, 10)}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <div className="text-right">
                      <p className="font-semibold text-sm text-text-primary">
                        {formatCurrency(b.total_price, b.currency)}
                      </p>
                      {outstanding > 0 && (
                        <p className="text-[11px] text-[#C46B67]">
                          Due: {formatCurrency(outstanding, b.currency)}
                        </p>
                      )}
                    </div>
                    {b.booking_url && (
                      <a
                        href={b.booking_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-border-subtle p-1.5 text-accent-primary"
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
        onClose={() => {
          setOpen(false);
          if (searchParams.get("new")) router.replace("/bookings");
        }}
        title="Add Booking"
        maxWidth="lg"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Trip</Label>
              <Select
                required
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
              >
                <option value="">Select trip...</option>
                {trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>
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
                placeholder="e.g. Delta Flight ATL → CDG"
              />
            </div>
            <div>
              <Label>Provider</Label>
              <Input
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
              />
            </div>
            <div>
              <Label>Reference Code</Label>
              <Input
                value={refCode}
                onChange={(e) => setRefCode(e.target.value)}
              />
            </div>
            <div>
              <Label>Start Date/Time</Label>
              <Input
                type="datetime-local"
                value={startDt}
                onChange={(e) => setStartDt(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Total Price</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={totalPrice}
                  onChange={(e) => setTotalPrice(e.target.value)}
                />
              </div>
              <div>
                <Label>Deposit Paid</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={depositPaid}
                  onChange={(e) => setDepositPaid(e.target.value)}
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label>Notes</Label>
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
