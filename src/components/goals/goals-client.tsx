"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Target, Plus, Trash2, Plane, PiggyBank } from "lucide-react";
import { updateStore, createId } from "@/lib/local-store";
import { formatCurrency } from "@/lib/utils";
import type { TravelGoal, Trip } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { TripFormDialog } from "@/components/trips/trip-form-dialog";

export function GoalsClient({
  userId,
  defaultCurrency,
  initialGoals,
}: {
  userId: string;
  defaultCurrency: string;
  initialGoals: TravelGoal[];
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  const [goals, setGoals] = useState<TravelGoal[]>(initialGoals);
  const [statusFilter, setStatusFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [country, setCountry] = useState("");
  const [destination, setDestination] = useState("");
  const [experience, setExperience] = useState("");
  const [bestTime, setBestTime] = useState("");
  const [targetYear, setTargetYear] = useState("2027");
  const [priority, setPriority] = useState<TravelGoal["priority"]>("medium");
  const [estBudget, setEstBudget] = useState("2500");
  const [savedAmt, setSavedAmt] = useState("0");
  const [status, setStatus] = useState<TravelGoal["status"]>("dreaming");
  const [notes, setNotes] = useState("");

  // Convert goal to trip
  const [convertingGoal, setConvertingGoal] = useState<TravelGoal | null>(null);

  useEffect(() => {
    if (searchParams.get("new") === "1") setOpen(true);
  }, [searchParams]);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return goals;
    return goals.filter((g) => g.status === statusFilter);
  }, [goals, statusFilter]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!country.trim() || !destination.trim()) return;
    setSaving(true);
    try {
      const data: TravelGoal = {
        id: createId(),
        user_id: userId,
        country: country.trim(),
        destination: destination.trim(),
        experience: experience.trim() || null,
        description: null,
        best_time_to_visit: bestTime.trim() || null,
        target_year: parseInt(targetYear, 10) || null,
        priority,
        estimated_budget: parseFloat(estBudget) || 0,
        saved_amount: parseFloat(savedAmt) || 0,
        currency: defaultCurrency,
        status,
        inspiration_url: null,
        cover_image_url: null,
        notes: notes.trim() || null,
        converted_trip_id: null,
        created_at: new Date().toISOString(),
      };
      updateStore((prev) => ({
        ...prev,
        goals: [data, ...prev.goals],
      }));
      setGoals((prev) => [data, ...prev]);
      toast({ title: "Travel goal added" });
      setOpen(false);
      setCountry("");
      setDestination("");
      setExperience("");
      setNotes("");
    } finally {
      setSaving(false);
    }
  }

  async function addSavings(goal: TravelGoal, delta: number) {
    const nextSaved = Math.max(0, goal.saved_amount + delta);
    setGoals((prev) =>
      prev.map((g) =>
        g.id === goal.id ? { ...g, saved_amount: nextSaved } : g
      )
    );
    updateStore((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goal.id ? { ...g, saved_amount: nextSaved } : g
      ),
    }));
    toast({ title: `Added ${formatCurrency(delta, goal.currency)} to savings` });
  }

  async function removeGoal(id: string) {
    updateStore((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
    setGoals((prev) => prev.filter((g) => g.id !== id));
    toast({ title: "Goal removed" });
  }

  async function handleGoalConverted(newTrip: Trip) {
    if (convertingGoal) {
      updateStore((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === convertingGoal.id
            ? { ...g, converted_trip_id: newTrip.id, status: "planning" }
            : g
        ),
      }));
    }
    router.push(`/trips/${newTrip.id}`);
  }

  return (
    <div className="space-y-6">
      <div
        data-tour="goals-header"
        className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
            Travel Goals &amp; Bucket List
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Save dream destinations, track savings progress, and convert goals directly into trips.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-36"
          >
            <option value="all">All Statuses</option>
            <option value="dreaming">Dreaming</option>
            <option value="interested">Interested</option>
            <option value="planning">Planning</option>
            <option value="saved">Saved</option>
            <option value="visited">Visited</option>
            <option value="archived">Archived</option>
          </Select>
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Goal
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Target className="h-6 w-6" />}
          title="No travel goals yet"
          description="Add destinations on your bucket list and track how much you've saved toward each one."
          actionLabel="Add Travel Goal"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((g) => {
            const pct =
              g.estimated_budget > 0
                ? Math.min(
                    100,
                    Math.round((g.saved_amount / g.estimated_budget) * 100)
                  )
                : 0;
            return (
              <Card key={g.id} className="flex flex-col justify-between">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-semibold text-text-primary">
                        {g.destination}
                      </h3>
                      <p className="text-xs text-text-secondary">
                        {g.country}
                        {g.target_year ? ` • Target ${g.target_year}` : ""}
                        {g.best_time_to_visit ? ` • Best: ${g.best_time_to_visit}` : ""}
                      </p>
                    </div>
                    <Badge variant="teal">{g.status}</Badge>
                  </div>

                  {g.experience && (
                    <p className="text-xs text-text-secondary">{g.experience}</p>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-text-secondary">Savings ({pct}%)</span>
                      <span className="font-semibold text-text-primary">
                        {formatCurrency(g.saved_amount, g.currency)} /{" "}
                        {formatCurrency(g.estimated_budget, g.currency)}
                      </span>
                    </div>
                    <ProgressBar value={g.saved_amount} max={g.estimated_budget || 1} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => addSavings(g, 100)}
                      >
                        <PiggyBank className="h-3.5 w-3.5" />
                        +$100
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setConvertingGoal(g)}
                      >
                        <Plane className="h-3.5 w-3.5" />
                        Plan Trip
                      </Button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeGoal(g.id)}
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
          if (searchParams.get("new")) router.replace("/goals");
        }}
        title="Add Travel Goal"
        maxWidth="md"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Destination / City</Label>
              <Input
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Reykjavik & Golden Circle"
              />
            </div>
            <div>
              <Label>Country</Label>
              <Input
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. Iceland"
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Experience / Highlight</Label>
              <Input
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="e.g. Northern Lights & Hot Springs"
              />
            </div>
            <div>
              <Label>Best Time to Visit</Label>
              <Input
                value={bestTime}
                onChange={(e) => setBestTime(e.target.value)}
                placeholder="e.g. Sept – March"
              />
            </div>
            <div>
              <Label>Target Year</Label>
              <Input
                type="number"
                value={targetYear}
                onChange={(e) => setTargetYear(e.target.value)}
              />
            </div>
            <div>
              <Label>Estimated Budget ({defaultCurrency})</Label>
              <Input
                type="number"
                min="0"
                step="50"
                value={estBudget}
                onChange={(e) => setEstBudget(e.target.value)}
              />
            </div>
            <div>
              <Label>Saved So Far ({defaultCurrency})</Label>
              <Input
                type="number"
                min="0"
                step="50"
                value={savedAmt}
                onChange={(e) => setSavedAmt(e.target.value)}
              />
            </div>
            <div>
              <Label>Status</Label>
              <Select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as TravelGoal["status"])
                }
              >
                <option value="dreaming">Dreaming</option>
                <option value="interested">Interested</option>
                <option value="planning">Planning</option>
                <option value="saved">Saved</option>
                <option value="visited">Visited</option>
              </Select>
            </div>
            <div>
              <Label>Priority</Label>
              <Select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as TravelGoal["priority"])
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </Select>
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
              Save Goal
            </Button>
          </div>
        </form>
      </Dialog>

      <TripFormDialog
        open={Boolean(convertingGoal)}
        onClose={() => setConvertingGoal(null)}
        userId={userId}
        defaultCurrency={convertingGoal?.currency || defaultCurrency}
        prefill={
          convertingGoal
            ? {
                main_destination: `${convertingGoal.destination}, ${convertingGoal.country}`,
                estimated_budget: convertingGoal.estimated_budget,
                description: convertingGoal.experience || "",
              }
            : undefined
        }
        onSaved={handleGoalConverted}
      />
    </div>
  );
}
