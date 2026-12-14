"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { CheckSquare, Square, Calendar, ArrowRight } from "lucide-react";
import { format } from "date-fns";
import { updateStore } from "@/lib/local-store";
import type { ChecklistTask, Trip } from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export function ChecklistsGlobalClient({
  trips,
  initialTasks,
}: {
  trips: Trip[];
  initialTasks: ChecklistTask[];
}) {
  const [tasks, setTasks] = useState<ChecklistTask[]>(initialTasks);
  const [tripFilter, setTripFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const today = format(new Date(), "yyyy-MM-dd");

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (tripFilter !== "all" && t.trip_id !== tripFilter) return false;
      if (statusFilter === "pending" && t.is_completed) return false;
      if (statusFilter === "completed" && !t.is_completed) return false;
      if (
        statusFilter === "overdue" &&
        (t.is_completed || !t.due_date || t.due_date >= today)
      )
        return false;
      return true;
    });
  }, [tasks, tripFilter, statusFilter, today]);

  async function toggle(task: ChecklistTask) {
    const next = !task.is_completed;
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, is_completed: next } : t))
    );
    updateStore((prev) => ({
      ...prev,
      checklistTasks: prev.checklistTasks.map((t) =>
        t.id === task.id ? { ...t, is_completed: next } : t
      ),
    }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
            Travel Checklists
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Stay ahead of passports, visas, check-ins, and trip preparation across all trips.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={tripFilter}
            onChange={(e) => setTripFilter(e.target.value)}
            className="w-44"
          >
            <option value="all">All Trips</option>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-36"
          >
            <option value="all">All Tasks</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
            <option value="completed">Completed</option>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-6 w-6" />}
          title="No checklist tasks found"
          description="Open a trip's Checklists tab to add tasks or load suggested preparation items."
          secondaryAction={
            trips[0] ? (
              <Link href={`/trips/${trips[0].id}?tab=checklists`}>
                <Button>Open Trip Checklist</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((task) => {
            const trip = trips.find((t) => t.id === task.trip_id);
            const overdue =
              !task.is_completed && task.due_date && task.due_date < today;
            return (
              <Card key={task.id}>
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggle(task)}
                      className="text-accent-primary cursor-pointer"
                    >
                      {task.is_completed ? (
                        <CheckSquare className="h-5 w-5 text-[#43876E]" />
                      ) : (
                        <Square className="h-5 w-5 text-[#9BA3AA]" />
                      )}
                    </button>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-medium text-sm ${
                            task.is_completed
                              ? "line-through text-text-secondary"
                              : "text-text-primary"
                          }`}
                        >
                          {task.title}
                        </span>
                        <Badge variant="outline">{task.category}</Badge>
                        {overdue && <Badge variant="danger">Overdue</Badge>}
                      </div>
                      <p className="mt-0.5 flex items-center gap-2 text-xs text-text-secondary">
                        {trip ? trip.name : "Trip"}
                        {task.due_date && (
                          <span className="inline-flex items-center gap-1">
                            • <Calendar className="h-3 w-3" /> {task.due_date}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  {trip && (
                    <Link
                      href={`/trips/${trip.id}?tab=checklists`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent-primary hover:underline"
                    >
                      Open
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
