"use client";

import React, { useState, useMemo } from "react";
import {
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Sparkles,
  Calendar,
} from "lucide-react";
import { addDays, format, parseISO } from "date-fns";
import { updateStore, createId } from "@/lib/local-store";
import {
  DEFAULT_CHECKLIST_SECTIONS,
  DEFAULT_CHECKLIST_SUGGESTIONS,
} from "@/lib/constants";
import type { ChecklistTask, Trip, TripMember } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

export function ChecklistTab({
  trip,
  userId,
  members,
  tasks,
  setTasks,
}: {
  trip: Trip;
  userId: string;
  members: TripMember[];
  tasks: ChecklistTask[];
  setTasks: React.Dispatch<React.SetStateAction<ChecklistTask[]>>;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(
    DEFAULT_CHECKLIST_SECTIONS[0]
  );
  const [priority, setPriority] = useState<ChecklistTask["priority"]>("medium");
  const [dueDate, setDueDate] = useState("");
  const [relDays, setRelDays] = useState("");
  const [assignedId, setAssignedId] = useState("");

  const travellers = useMemo(
    () =>
      members
        .map((m) => m.traveller)
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [members]
  );

  const completedCount = tasks.filter((t) => t.is_completed).length;
  const pct =
    tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  async function addSuggestions() {
    setSaving(true);
    try {
      const start = parseISO(trip.start_date);
      const rows: ChecklistTask[] = DEFAULT_CHECKLIST_SUGGESTIONS.map((s) => ({
        id: createId(),
        trip_id: trip.id,
        group_id: null,
        user_id: userId,
        assigned_traveller_id: null,
        booking_id: null,
        title: s.title,
        description: null,
        category: s.category,
        relative_days_before: s.relativeDays,
        due_date: format(addDays(start, -s.relativeDays), "yyyy-MM-dd"),
        priority: "medium" as const,
        is_completed: false,
        notes: null,
      }));
      updateStore((prev) => ({
        ...prev,
        checklistTasks: [...prev.checklistTasks, ...rows],
      }));
      setTasks((prev) => [...prev, ...rows]);
      toast({ title: "Suggested checklist tasks added" });
    } finally {
      setSaving(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const relNum = relDays ? parseInt(relDays, 10) : null;
      const computedDue =
        dueDate ||
        (relNum !== null && Number.isFinite(relNum)
          ? format(addDays(parseISO(trip.start_date), -relNum), "yyyy-MM-dd")
          : null);

      const data: ChecklistTask = {
        id: createId(),
        trip_id: trip.id,
        group_id: null,
        user_id: userId,
        assigned_traveller_id: assignedId || null,
        booking_id: null,
        title: title.trim(),
        description: null,
        category,
        priority,
        due_date: computedDue,
        relative_days_before: relNum,
        is_completed: false,
        notes: null,
      };
      updateStore((prev) => ({
        ...prev,
        checklistTasks: [...prev.checklistTasks, data],
      }));
      setTasks((prev) => [...prev, data]);
      toast({ title: "Checklist task added" });
      setOpen(false);
      setTitle("");
      setDueDate("");
      setRelDays("");
    } finally {
      setSaving(false);
    }
  }

  async function toggleTask(task: ChecklistTask) {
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

  async function removeTask(id: string) {
    updateStore((prev) => ({
      ...prev,
      checklistTasks: prev.checklistTasks.filter((t) => t.id !== id),
    }));
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-text-primary">
                Preparation Progress
              </span>
              <span className="font-bold text-accent-primary">{pct}%</span>
            </div>
            <ProgressBar value={completedCount} max={tasks.length || 1} />
            <p className="text-xs text-text-secondary">
              {completedCount} completed • {tasks.length - completedCount} remaining
            </p>
          </div>
          <div className="flex items-center gap-2">
            {tasks.length === 0 && (
              <Button
                size="sm"
                variant="secondary"
                onClick={addSuggestions}
                isLoading={saving}
              >
                <Sparkles className="h-4 w-4" />
                Load Suggestions
              </Button>
            )}
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Task
            </Button>
          </div>
        </CardContent>
      </Card>

      {tasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-6 w-6" />}
          title="No checklist tasks yet"
          description="Track passports, travel insurance, visas, and departure tasks with trip-relative due dates."
          actionLabel="Add First Task"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => {
            const owner = travellers.find(
              (t) => t.id === task.assigned_traveller_id
            );
            const isOverdue =
              !task.is_completed &&
              task.due_date &&
              task.due_date < format(new Date(), "yyyy-MM-dd");

            return (
              <Card key={task.id}>
                <CardContent className="p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleTask(task)}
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
                          className={`text-sm font-medium ${
                            task.is_completed
                              ? "line-through text-text-secondary"
                              : "text-text-primary"
                          }`}
                        >
                          {task.title}
                        </span>
                        <Badge variant="outline">{task.category}</Badge>
                        {isOverdue && <Badge variant="danger">Overdue</Badge>}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                        {task.due_date && (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Due {task.due_date}
                          </span>
                        )}
                        {owner && <span>Assigned: {owner.name}</span>}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeTask(task.id)}
                    className="rounded p-1.5 text-text-secondary hover:text-[#C46B67] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Add Checklist Task"
        maxWidth="md"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Task Title</Label>
              <Input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Confirm airport transfer"
              />
            </div>
            <div>
              <Label>Section</Label>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {DEFAULT_CHECKLIST_SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Priority</Label>
              <Select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as ChecklistTask["priority"])
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
            </div>
            <div>
              <Label>Specific Due Date (Optional)</Label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Or Days Before Departure</Label>
              <Input
                type="number"
                min="0"
                value={relDays}
                onChange={(e) => setRelDays(e.target.value)}
                placeholder="e.g. 7"
              />
            </div>
            {travellers.length > 0 && (
              <div className="sm:col-span-2">
                <Label>Assigned Traveller</Label>
                <Select
                  value={assignedId}
                  onChange={(e) => setAssignedId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {travellers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}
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
              Save Task
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
