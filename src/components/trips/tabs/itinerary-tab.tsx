"use client";

import React, { useState, useMemo } from "react";
import {
  CalendarDays,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  ArrowUp,
  ArrowDown,
  Clock,
  MapPin,
} from "lucide-react";
import { format, parseISO, differenceInCalendarDays } from "date-fns";
import { updateStore, createId } from "@/lib/local-store";
import { formatCurrency } from "@/lib/utils";
import { roundCurrency } from "@/lib/finance";
import type { ItineraryItem, Trip, Booking } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

const ACTIVITY_CATEGORIES: ItineraryItem["category"][] = [
  "transportation",
  "hotel_checkin",
  "sightseeing",
  "food",
  "shopping",
  "tours",
  "entertainment",
  "relaxation",
  "other",
];

export function ItineraryTab({
  trip,
  userId,
  items,
  setItems,
  bookings,
}: {
  trip: Trip;
  userId: string;
  items: ItineraryItem[];
  setItems: React.Dispatch<React.SetStateAction<ItineraryItem[]>>;
  bookings: Booking[];
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "timeline">("list");

  const [title, setTitle] = useState("");
  const [actDate, setActDate] = useState(trip.start_date);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("11:00");
  const [destName, setDestName] = useState("");
  const [category, setCategory] =
    useState<ItineraryItem["category"]>("sightseeing");
  const [estCost, setEstCost] = useState("0");
  const [bookingId, setBookingId] = useState("");
  const [notes, setNotes] = useState("");

  const groupedByDate = useMemo(() => {
    const map = new Map<string, ItineraryItem[]>();
    const sorted = [...items].sort((a, b) => {
      if (a.activity_date !== b.activity_date) {
        return a.activity_date.localeCompare(b.activity_date);
      }
      return a.sort_order - b.sort_order;
    });
    for (const item of sorted) {
      const list = map.get(item.activity_date) || [];
      list.push(item);
      map.set(item.activity_date, list);
    }
    return Array.from(map.entries());
  }, [items]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const dayItems = items.filter((i) => i.activity_date === actDate);
      const data: ItineraryItem = {
        id: createId(),
        trip_id: trip.id,
        user_id: userId,
        booking_id: bookingId || null,
        title: title.trim(),
        activity_date: actDate,
        start_time: startTime || null,
        end_time: endTime || null,
        destination_name: destName.trim() || null,
        address: null,
        category,
        description: null,
        estimated_cost: parseFloat(estCost) || 0,
        currency: trip.currency,
        participants_text: null,
        map_url: null,
        notes: notes.trim() || null,
        image_url: null,
        is_completed: false,
        sort_order: dayItems.length,
      };
      updateStore((prev) => ({
        ...prev,
        itineraries: [...prev.itineraries, data],
      }));
      setItems((prev) => [...prev, data]);
      toast({ title: "Activity added to itinerary" });
      setOpen(false);
      setTitle("");
      setEstCost("0");
      setNotes("");
    } finally {
      setSaving(false);
    }
  }

  async function toggleComplete(item: ItineraryItem) {
    const next = !item.is_completed;
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_completed: next } : i))
    );
    updateStore((prev) => ({
      ...prev,
      itineraries: prev.itineraries.map((i) =>
        i.id === item.id ? { ...i, is_completed: next } : i
      ),
    }));
  }

  async function moveInDay(dayList: ItineraryItem[], idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= dayList.length) return;
    const copy = [...dayList];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    const reordered = copy.map((item, i) => ({ ...item, sort_order: i }));
    const idMap = new Map(reordered.map((x) => [x.id, x]));
    setItems((prev) => prev.map((x) => idMap.get(x.id) || x));
    updateStore((prev) => ({
      ...prev,
      itineraries: prev.itineraries.map((x) => idMap.get(x.id) || x),
    }));
  }

  async function remove(id: string) {
    updateStore((prev) => ({
      ...prev,
      itineraries: prev.itineraries.filter((i) => i.id !== id),
    }));
    setItems((prev) => prev.filter((i) => i.id !== id));
    toast({ title: "Activity deleted" });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-text-primary">
            Daily Itinerary ({items.length} activities)
          </h3>
          <p className="text-xs text-text-secondary">
            Organize your day-by-day schedule, link bookings, and track daily estimated costs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-border-subtle bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer ${
                viewMode === "list"
                  ? "bg-accent-soft text-accent-primary"
                  : "text-text-secondary"
              }`}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("timeline")}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer ${
                viewMode === "timeline"
                  ? "bg-accent-soft text-accent-primary"
                  : "text-text-secondary"
              }`}
            >
              Timeline
            </button>
          </div>
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Activity
          </Button>
        </div>
      </div>

      {groupedByDate.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" />}
          title="No itinerary activities yet"
          description="Build your day-by-day travel schedule with times, locations, and linked reservations."
          actionLabel="Add First Activity"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="space-y-6">
          {groupedByDate.map(([dateStr, dayItems]) => {
            const dayNum =
              differenceInCalendarDays(
                parseISO(dateStr),
                parseISO(trip.start_date)
              ) + 1;
            const dailySpend = roundCurrency(
              dayItems.reduce((s, i) => s + (i.estimated_cost || 0), 0)
            );

            return (
              <div key={dateStr} className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="teal">
                      {dayNum >= 1 ? `Day ${dayNum}` : "Pre-Trip"}
                    </Badge>
                    <h4 className="font-semibold text-text-primary">
                      {format(parseISO(dateStr), "EEEE, MMM d, yyyy")}
                    </h4>
                  </div>
                  <span className="text-xs text-text-secondary">
                    {dayItems.length} activities • Est.{" "}
                    {formatCurrency(dailySpend, trip.currency)}
                  </span>
                </div>

                <div
                  className={
                    viewMode === "timeline"
                      ? "relative border-l-2 border-[#E8F1EF] pl-4 space-y-3 ml-2"
                      : "space-y-2.5"
                  }
                >
                  {dayItems.map((item, idx) => (
                    <Card key={item.id}>
                      <CardContent className="p-3.5 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => toggleComplete(item)}
                            className="mt-0.5 text-accent-primary cursor-pointer"
                          >
                            {item.is_completed ? (
                              <CheckCircle2 className="h-5 w-5 text-[#43876E]" />
                            ) : (
                              <Circle className="h-5 w-5 text-[#9BA3AA]" />
                            )}
                          </button>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`font-medium text-sm ${
                                  item.is_completed
                                    ? "line-through text-text-secondary"
                                    : "text-text-primary"
                                }`}
                              >
                                {item.title}
                              </span>
                              <Badge variant="outline">
                                {item.category.replace("_", " ")}
                              </Badge>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                              {(item.start_time || item.end_time) && (
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {item.start_time?.slice(0, 5)}
                                  {item.end_time
                                    ? ` – ${item.end_time.slice(0, 5)}`
                                    : ""}
                                </span>
                              )}
                              {item.destination_name && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="h-3 w-3" />
                                  {item.destination_name}
                                </span>
                              )}
                              {item.estimated_cost > 0 && (
                                <span>
                                  Est.{" "}
                                  {formatCurrency(
                                    item.estimated_cost,
                                    item.currency
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => moveInDay(dayItems, idx, -1)}
                            disabled={idx === 0}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => moveInDay(dayItems, idx, 1)}
                            disabled={idx === dayItems.length - 1}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => remove(item.id)}
                            className="text-[#C46B67]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Add Itinerary Activity"
        maxWidth="md"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Activity Title</Label>
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Visit Fushimi Inari Shrine"
              />
            </div>
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                required
                value={actDate}
                onChange={(e) => setActDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Category</Label>
              <Select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as ItineraryItem["category"])
                }
              >
                {ACTIVITY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.replace("_", " ")}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Start Time</Label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div>
              <Label>End Time</Label>
              <Input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
            <div>
              <Label>Location / Destination</Label>
              <Input
                value={destName}
                onChange={(e) => setDestName(e.target.value)}
                placeholder="e.g. Kyoto"
              />
            </div>
            <div>
              <Label>Estimated Cost ({trip.currency})</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={estCost}
                onChange={(e) => setEstCost(e.target.value)}
              />
            </div>
            {bookings.length > 0 && (
              <div className="sm:col-span-2">
                <Label>Link Booking (Optional)</Label>
                <Select
                  value={bookingId}
                  onChange={(e) => setBookingId(e.target.value)}
                >
                  <option value="">None</option>
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </Select>
              </div>
            )}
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
              Save Activity
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
