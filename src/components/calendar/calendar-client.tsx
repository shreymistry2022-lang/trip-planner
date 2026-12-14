"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  addMonths,
  subMonths,
} from "date-fns";
import type { Trip, Booking, ItineraryItem, ChecklistTask } from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";

interface CalendarEvent {
  id: string;
  date: string;
  title: string;
  type: "trip" | "booking" | "itinerary" | "checklist";
  tripId: string;
  href: string;
}

export function CalendarClient({
  trips,
  bookings,
  itineraries,
  tasks,
}: {
  trips: Trip[];
  bookings: Booking[];
  itineraries: ItineraryItem[];
  tasks: ChecklistTask[];
}) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [view, setView] = useState<"month" | "agenda">("month");
  const [tripFilter, setTripFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const events = useMemo(() => {
    const list: CalendarEvent[] = [];
    for (const t of trips) {
      list.push({
        id: `t-start-${t.id}`,
        date: t.start_date,
        title: `Start: ${t.name}`,
        type: "trip",
        tripId: t.id,
        href: `/trips/${t.id}`,
      });
      if (t.end_date !== t.start_date) {
        list.push({
          id: `t-end-${t.id}`,
          date: t.end_date,
          title: `Return: ${t.name}`,
          type: "trip",
          tripId: t.id,
          href: `/trips/${t.id}`,
        });
      }
    }
    for (const b of bookings) {
      if (!b.start_datetime) continue;
      list.push({
        id: `b-${b.id}`,
        date: b.start_datetime.slice(0, 10),
        title: b.title,
        type: "booking",
        tripId: b.trip_id,
        href: `/trips/${b.trip_id}?tab=bookings`,
      });
    }
    for (const i of itineraries) {
      list.push({
        id: `i-${i.id}`,
        date: i.activity_date,
        title: i.title,
        type: "itinerary",
        tripId: i.trip_id,
        href: `/trips/${i.trip_id}?tab=itinerary`,
      });
    }
    for (const c of tasks) {
      if (!c.due_date) continue;
      list.push({
        id: `c-${c.id}`,
        date: c.due_date,
        title: `Task: ${c.title}`,
        type: "checklist",
        tripId: c.trip_id,
        href: `/trips/${c.trip_id}?tab=checklists`,
      });
    }

    return list
      .filter((ev) => {
        if (tripFilter !== "all" && ev.tripId !== tripFilter) return false;
        if (typeFilter !== "all" && ev.type !== typeFilter) return false;
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [trips, bookings, itineraries, tasks, tripFilter, typeFilter]);

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth));
    const end = endOfWeek(endOfMonth(currentMonth));
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const badgeColor = (type: CalendarEvent["type"]) => {
    switch (type) {
      case "trip":
        return "bg-accent-primary text-white";
      case "booking":
        return "bg-accent-soft text-accent-primary";
      case "itinerary":
        return "bg-[#FBF0EC] text-[#B86A4F]";
      case "checklist":
        return "bg-[#FBF4E7] text-[#B07A2D]";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
            Travel Calendar
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Unified view of trips, bookings, itinerary activities, and task deadlines.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={tripFilter}
            onChange={(e) => setTripFilter(e.target.value)}
            className="w-40"
          >
            <option value="all">All Trips</option>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-36"
          >
            <option value="all">All Items</option>
            <option value="trip">Trips</option>
            <option value="booking">Bookings</option>
            <option value="itinerary">Itinerary</option>
            <option value="checklist">Tasks</option>
          </Select>
          <div className="inline-flex rounded-xl border border-border-subtle bg-white p-0.5">
            <button
              type="button"
              onClick={() => setView("month")}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                view === "month"
                  ? "bg-accent-soft text-accent-primary"
                  : "text-text-secondary"
              }`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setView("agenda")}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                view === "agenda"
                  ? "bg-accent-soft text-accent-primary"
                  : "text-text-secondary"
              }`}
            >
              Agenda
            </button>
          </div>
        </div>
      </div>

      {view === "month" ? (
        <Card data-tour="calendar-view">
          <CardContent className="p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-text-primary">
                {format(currentMonth, "MMMM yyyy")}
              </h2>
              <div className="flex items-center gap-1.5">
                <Button
                  size="icon"
                  variant="outline"
                  onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCurrentMonth(new Date())}
                >
                  Today
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-px rounded-xl border border-border-subtle bg-[#E7EAE8] overflow-hidden">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div
                  key={d}
                  className="bg-bg-primary py-2 text-center text-xs font-semibold text-text-secondary"
                >
                  {d}
                </div>
              ))}
              {monthDays.map((day) => {
                const dateStr = format(day, "yyyy-MM-dd");
                const dayEvents = events.filter((e) => e.date === dateStr);
                const inMonth = isSameMonth(day, currentMonth);
                return (
                  <div
                    key={dateStr}
                    className={`min-h-[88px] bg-white p-1.5 ${
                      !inMonth ? "opacity-45" : ""
                    }`}
                  >
                    <span className="text-xs font-medium text-text-secondary">
                      {format(day, "d")}
                    </span>
                    <div className="mt-1 space-y-1">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <Link
                          key={ev.id}
                          href={ev.href}
                          className={`block truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${badgeColor(
                            ev.type
                          )}`}
                        >
                          {ev.title}
                        </Link>
                      ))}
                      {dayEvents.length > 3 && (
                        <span className="block text-[10px] text-text-secondary pl-1">
                          +{dayEvents.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-4 sm:p-6">
            {events.length === 0 ? (
              <div className="py-10 text-center text-sm text-text-secondary">
                <CalendarDays className="mx-auto mb-2 h-6 w-6 text-accent-primary" />
                No scheduled events match your filters.
              </div>
            ) : (
              <div className="divide-y divide-[#E7EAE8]">
                {events.map((ev) => (
                  <Link
                    key={ev.id}
                    href={ev.href}
                    className="flex items-center justify-between py-3 hover:bg-bg-primary px-2 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-24 text-xs font-semibold text-text-secondary">
                        {ev.date}
                      </span>
                      <span className="text-sm font-medium text-text-primary">
                        {ev.title}
                      </span>
                    </div>
                    <Badge variant="outline">{ev.type}</Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
