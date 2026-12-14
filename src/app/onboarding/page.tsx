"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Compass,
  User,
  Wallet,
  Sparkles,
  Users,
  Plane,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
} from "lucide-react";
import {
  loadStore,
  updateStore,
  createId,
  seedDemoTripInStore,
  LOCAL_USER_ID,
} from "@/lib/local-store";
import { SUPPORTED_CURRENCIES, TRAVEL_PREFERENCES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

interface CompanionDraft {
  name: string;
  relationship: string;
}

export default function OnboardingPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState(1);

  const [fullName, setFullName] = useState("");
  const [country, setCountry] = useState("United States");
  const [currency, setCurrency] = useState("USD");
  const [timezone, setTimezone] = useState("America/New_York");

  const [monthlyBudget, setMonthlyBudget] = useState("");
  const [savingsTarget, setSavingsTarget] = useState("");
  const [preferences, setPreferences] = useState<string[]>([]);

  const [companions, setCompanions] = useState<CompanionDraft[]>([]);
  const [compName, setCompName] = useState("");
  const [compRelation, setCompRelation] = useState("Family");

  useEffect(() => {
    const store = loadStore();
    if (store.profile.full_name && store.profile.full_name !== "Traveller") {
      setFullName(store.profile.full_name);
    }
    setCountry(store.profile.country || "United States");
    setCurrency(store.profile.default_currency || "USD");
    setTimezone(store.profile.timezone || "America/New_York");
    setPreferences(store.profile.travel_preferences || []);
  }, []);

  function togglePreference(pref: string) {
    setPreferences((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]
    );
  }

  function addCompanion() {
    if (!compName.trim()) return;
    setCompanions((prev) => [
      ...prev,
      { name: compName.trim(), relationship: compRelation },
    ]);
    setCompName("");
  }

  function saveOnboarding() {
    const nowIso = new Date().toISOString();
    const now = new Date();
    const budgetNum = parseFloat(monthlyBudget);
    const savingsNum = parseFloat(savingsTarget);

    updateStore((prev) => {
      const nextTravellers = [...prev.travellers];
      const selfIdx = nextTravellers.findIndex((t) => t.is_self);
      if (selfIdx >= 0 && fullName.trim()) {
        nextTravellers[selfIdx] = {
          ...nextTravellers[selfIdx],
          name: fullName.trim(),
          updated_at: nowIso,
        };
      }
      for (const c of companions) {
        if (!nextTravellers.some((t) => t.name === c.name)) {
          nextTravellers.push({
            id: createId(),
            user_id: LOCAL_USER_ID,
            name: c.name,
            avatar_url: null,
            email: null,
            phone: null,
            relationship: c.relationship,
            group_label: null,
            notes: null,
            is_self: false,
            created_at: nowIso,
            updated_at: nowIso,
          });
        }
      }

      const nextBudgets = [...prev.monthlyBudgets];
      if (Number.isFinite(budgetNum) && budgetNum > 0) {
        const m = now.getMonth() + 1;
        const y = now.getFullYear();
        const idx = nextBudgets.findIndex(
          (b) => b.budget_month === m && b.budget_year === y
        );
        const row = {
          id: idx >= 0 ? nextBudgets[idx].id : createId(),
          user_id: LOCAL_USER_ID,
          budget_month: m,
          budget_year: y,
          planned_amount: budgetNum,
          currency,
          is_recurring: true,
          notes: null,
          created_at: nowIso,
          updated_at: nowIso,
        };
        if (idx >= 0) nextBudgets[idx] = row;
        else nextBudgets.push(row);
      }

      const nextGoals = [...prev.goals];
      if (Number.isFinite(savingsNum) && savingsNum > 0) {
        nextGoals.unshift({
          id: createId(),
          user_id: LOCAL_USER_ID,
          country: "General",
          destination: "Annual Travel Savings Fund",
          experience: null,
          description: null,
          best_time_to_visit: null,
          target_year: now.getFullYear(),
          priority: "high",
          estimated_budget: savingsNum,
          saved_amount: 0,
          currency,
          status: "planning",
          inspiration_url: null,
          cover_image_url: null,
          notes: null,
          converted_trip_id: null,
          created_at: nowIso,
        });
      }

      return {
        ...prev,
        profile: {
          ...prev.profile,
          full_name: fullName.trim() || "Traveller",
          country,
          default_currency: currency,
          timezone,
          travel_preferences: preferences,
          onboarding_completed: true,
          updated_at: nowIso,
        },
        travellers: nextTravellers,
        monthlyBudgets: nextBudgets,
        goals: nextGoals,
      };
    });
  }

  function finishAction(mode: "dashboard" | "new-trip" | "demo") {
    saveOnboarding();
    if (mode === "demo") {
      const tripId = seedDemoTripInStore();
      toast({
        title: "Sample Demo Trip Loaded",
        description: "Clearly labelled as demo data in local storage.",
      });
      router.push(`/trips/${tripId}`);
      return;
    }

    toast({ title: "Setup complete!" });
    if (mode === "new-trip") {
      router.push("/trips?new=1");
    } else {
      router.push("/dashboard");
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F8F7] px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#286E70] text-white">
              <Compass className="h-5 w-5" />
            </span>
            <span className="font-editorial text-xl text-[#202B35]">
              Trip Planner
            </span>
          </div>
          <span className="text-xs font-semibold text-[#78828B]">
            Step {step} of 6
          </span>
        </div>

        <div className="mb-6 grid grid-cols-6 gap-2">
          {[1, 2, 3, 4, 5, 6].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full transition-colors ${
                s <= step ? "bg-[#286E70]" : "bg-[#E7EAE8]"
              }`}
            />
          ))}
        </div>

        <Card>
          <CardContent className="p-6 sm:p-8">
            {step === 1 && (
              <div className="space-y-5 text-center py-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F1EF] text-[#286E70]">
                  <Compass className="h-7 w-7" />
                </div>
                <h1 className="font-editorial text-3xl text-[#202B35]">
                  Let&apos;s organize your next adventure.
                </h1>
                <p className="mx-auto max-w-md text-sm leading-relaxed text-[#78828B]">
                  Manage your travel planning, monthly budgets, bookings,
                  group expenses, packing lists, and memories — stored locally
                  in your browser with no sign-in required.
                </p>
                <div className="pt-2">
                  <Button size="lg" onClick={() => setStep(2)}>
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F1EF] text-[#286E70]">
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-[#202B35]">
                      Personal details
                    </h2>
                    <p className="text-sm text-[#78828B]">
                      Set your default currency and region.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Label>Full Name</Label>
                    <Input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Morgan"
                    />
                  </div>
                  <div>
                    <Label>Country</Label>
                    <Input
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label>Default Currency</Label>
                    <Select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                    >
                      {SUPPORTED_CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} — {c.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Time Zone</Label>
                    <Select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                    >
                      <option value="America/New_York">Eastern Time (US)</option>
                      <option value="America/Chicago">Central Time (US)</option>
                      <option value="America/Denver">Mountain Time (US)</option>
                      <option value="America/Los_Angeles">Pacific Time (US)</option>
                      <option value="Europe/London">London (GMT/BST)</option>
                      <option value="Europe/Paris">Central Europe (CET)</option>
                      <option value="Asia/Tokyo">Tokyo (JST)</option>
                      <option value="UTC">UTC</option>
                    </Select>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F1EF] text-[#286E70]">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-[#202B35]">
                      How much would you like to allocate to travel each month?
                    </h2>
                    <p className="text-sm text-[#78828B]">
                      Optional — you can adjust this anytime in Budget &amp; Expenses.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Monthly Travel Budget ({currency})</Label>
                    <Input
                      type="number"
                      min="0"
                      step="50"
                      value={monthlyBudget}
                      onChange={(e) => setMonthlyBudget(e.target.value)}
                      placeholder="e.g. 600"
                    />
                  </div>
                  <div>
                    <Label>Optional Travel Savings Target ({currency})</Label>
                    <Input
                      type="number"
                      min="0"
                      step="100"
                      value={savingsTarget}
                      onChange={(e) => setSavingsTarget(e.target.value)}
                      placeholder="e.g. 5000"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F1EF] text-[#286E70]">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-[#202B35]">
                      Travel preferences
                    </h2>
                    <p className="text-sm text-[#78828B]">
                      Select the types of trips you usually plan (optional).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {TRAVEL_PREFERENCES.map((pref) => {
                    const selected = preferences.includes(pref);
                    return (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => togglePreference(pref)}
                        className={`rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                          selected
                            ? "border-[#286E70] bg-[#E8F1EF] text-[#286E70]"
                            : "border-[#E7EAE8] bg-white text-[#202B35] hover:bg-[#F7F8F7]"
                        }`}
                      >
                        {pref}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F1EF] text-[#286E70]">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-[#202B35]">
                      Family &amp; travel companions
                    </h2>
                    <p className="text-sm text-[#78828B]">
                      Add frequent travel partners to reuse across trips (optional).
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    value={compName}
                    onChange={(e) => setCompName(e.target.value)}
                    placeholder="Companion name"
                  />
                  <Select
                    value={compRelation}
                    onChange={(e) => setCompRelation(e.target.value)}
                    className="sm:w-40"
                  >
                    <option value="Family">Family</option>
                    <option value="Partner">Partner</option>
                    <option value="Friend">Friend</option>
                    <option value="Child">Child</option>
                    <option value="Colleague">Colleague</option>
                  </Select>
                  <Button type="button" variant="secondary" onClick={addCompanion}>
                    <Plus className="h-4 w-4" />
                    Add
                  </Button>
                </div>

                {companions.length > 0 && (
                  <div className="space-y-2">
                    {companions.map((c, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-xl border border-[#E7EAE8] px-3.5 py-2 text-sm"
                      >
                        <div>
                          <span className="font-medium text-[#202B35]">
                            {c.name}
                          </span>
                          <span className="ml-2 text-xs text-[#78828B]">
                            {c.relationship}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setCompanions((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-[#78828B] hover:text-[#C46B67] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {step === 6 && (
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F1EF] text-[#286E70]">
                    <Plane className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-[#202B35]">
                      You&apos;re ready to start!
                    </h2>
                    <p className="text-sm text-[#78828B]">
                      Choose how you would like to begin.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3">
                  <Button
                    size="lg"
                    className="w-full justify-between"
                    onClick={() => finishAction("new-trip")}
                  >
                    <span>Create My First Trip</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    size="lg"
                    variant="secondary"
                    className="w-full justify-between"
                    onClick={() => finishAction("dashboard")}
                  >
                    <span>Explore Dashboard</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full justify-between"
                    onClick={() => finishAction("demo")}
                  >
                    <span>Load Sample Demo Trip (Labelled Demo Data)</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {step > 1 && step < 6 && (
              <div className="mt-8 flex items-center justify-between border-t border-[#E7EAE8] pt-5">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStep((s) => s - 1)}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
                <div className="flex items-center gap-2">
                  {step >= 3 && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setStep((s) => s + 1)}
                    >
                      Skip
                    </Button>
                  )}
                  <Button type="button" onClick={() => setStep((s) => s + 1)}>
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
