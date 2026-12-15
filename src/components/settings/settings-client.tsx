"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Upload, Plus, Trash2, Sparkles, FileSpreadsheet, HardDriveDownload, Lock, Moon, Sun } from "lucide-react";
import { format } from "date-fns";
import { IS_DEMO_MODE, getCheckoutUrl } from "@/lib/demo-mode";
import {
  loadStore,
  saveStore,
  updateStore,
  clearStore,
  createId,
  seedDemoTripInStore,
  type LocalStoreData,
} from "@/lib/local-store";
import { COLOR_THEMES } from "@/lib/themes";
import { useColorTheme } from "@/components/ui/theme-provider";
import { SUPPORTED_CURRENCIES } from "@/lib/constants";
import type { Profile, TravellerProfile } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

export function SettingsClient({
  userId,
  initialProfile,
  initialTravellers,
}: {
  userId: string;
  initialProfile: Profile;
  initialTravellers: TravellerProfile[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { theme, setThemeId, isDark, toggleDark } = useColorTheme();

  const [fullName, setFullName] = useState(initialProfile.full_name || "");
  const [country, setCountry] = useState(
    initialProfile.country || "United States"
  );
  const [currency, setCurrency] = useState(
    initialProfile.default_currency || "USD"
  );
  const [timezone, setTimezone] = useState(
    initialProfile.timezone || "America/New_York"
  );
  const [saving, setSaving] = useState(false);

  const [travellers, setTravellers] =
    useState<TravellerProfile[]>(initialTravellers);
  const [newName, setNewName] = useState("");
  const [newRelation, setNewRelation] = useState("Family");
  const [clearOpen, setClearOpen] = useState(false);

  function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      updateStore((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          full_name: fullName.trim() || "Traveller",
          country,
          default_currency: currency,
          timezone,
          updated_at: nowIso,
        },
      }));
      toast({ title: "Settings saved" });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  function addTraveller(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    const nowIso = new Date().toISOString();
    const data: TravellerProfile = {
      id: createId(),
      user_id: userId,
      name: newName.trim(),
      avatar_url: null,
      email: null,
      phone: null,
      relationship: newRelation,
      group_label: null,
      notes: null,
      is_self: false,
      created_at: nowIso,
      updated_at: nowIso,
    };
    updateStore((prev) => ({
      ...prev,
      travellers: [...prev.travellers, data],
    }));
    setTravellers((prev) => [...prev, data]);
    setNewName("");
    toast({ title: "Traveller profile saved" });
  }

  function removeTraveller(id: string) {
    updateStore((prev) => ({
      ...prev,
      travellers: prev.travellers.filter((t) => t.id !== id),
    }));
    setTravellers((prev) => prev.filter((t) => t.id !== id));
    toast({ title: "Traveller removed" });
  }

  function exportJsonBackup() {
    const store = loadStore();
    const backup = {
      exportedAt: new Date().toISOString(),
      version: 1,
      data: store,
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `trip-planner-backup-${format(new Date(), "yyyy-MM-dd")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "JSON backup downloaded" });
  }

  async function importJsonBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const data: LocalStoreData = parsed.data || parsed;
      if (!data.profile || !Array.isArray(data.trips)) {
        throw new Error("Invalid Trip Planner backup file");
      }
      saveStore(data);
      toast({ title: "Backup restored!" });
      window.location.reload();
    } catch (err) {
      toast({
        title: "Restore failed",
        description: err instanceof Error ? err.message : "Invalid JSON",
        type: "error",
      });
    } finally {
      e.target.value = "";
    }
  }

  function exportCsvTable(kind: "trips" | "expenses" | "bookings") {
    const store = loadStore();
    let headers: string[] = [];
    let rows: string[] = [];

    if (kind === "trips") {
      headers = ["Name", "Destination", "Type", "Status", "Start Date", "End Date", "Travellers", "Currency", "Estimated Budget"];
      rows = store.trips.map((t) =>
        [
          `"${t.name.replace(/"/g, '""')}"`,
          `"${t.main_destination.replace(/"/g, '""')}"`,
          t.trip_type,
          t.status,
          t.start_date,
          t.end_date,
          t.traveller_count,
          t.currency,
          t.estimated_budget,
        ].join(",")
      );
    } else if (kind === "expenses") {
      headers = ["Date", "Title", "Trip", "Category", "Amount", "Currency", "Status"];
      rows = store.expenses
        .filter((e) => !e.is_deleted)
        .map((e) => {
          const tripName = store.trips.find((t) => t.id === e.trip_id)?.name || "";
          return [
            e.expense_date,
            `"${e.title.replace(/"/g, '""')}"`,
            `"${tripName.replace(/"/g, '""')}"`,
            `"${e.category_name.replace(/"/g, '""')}"`,
            e.base_amount,
            e.base_currency,
            e.payment_status,
          ].join(",");
        });
    } else {
      headers = ["Title", "Category", "Status", "Provider", "Reference", "Total Price", "Deposit Paid", "Currency"];
      rows = store.bookings.map((b) =>
        [
          `"${b.title.replace(/"/g, '""')}"`,
          b.category,
          b.status,
          `"${(b.provider || "").replace(/"/g, '""')}"`,
          `"${(b.reference_code || "").replace(/"/g, '""')}"`,
          b.total_price,
          b.deposit_paid,
          b.currency,
        ].join(",")
      );
    }

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `trip-planner-${kind}-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: `Downloaded ${kind} CSV` });
  }

  function handleClearAll() {
    clearStore();
    setClearOpen(false);
    toast({ title: "All local data cleared" });
    window.location.href = "/dashboard";
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
          Settings
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          All data is stored locally in your browser&apos;s localStorage — no sign-in required.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Appearance &amp; Color Combination</CardTitle>
            <CardDescription>
              Switch between Light &amp; Dark mode and choose a color palette for your workspace
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              toggleDark();
              toast({ title: !isDark ? "Dark mode enabled" : "Light mode enabled" });
            }}
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            {isDark ? "Light Mode" : "Dark Mode"}
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {COLOR_THEMES.map((t) => {
              const active = theme.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setThemeId(t.id);
                    toast({ title: `Theme switched to ${t.name}` });
                  }}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    active
                      ? "border-accent-primary bg-accent-soft"
                      : "border-border-subtle bg-surface hover:bg-bg-primary"
                  }`}
                >
                  <div className="flex items-center gap-1 pt-0.5 shrink-0">
                    <span
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: t.accentPrimary }}
                    />
                    <span
                      className="h-4 w-4 rounded-full border border-black/10"
                      style={{ backgroundColor: t.accentSecondary }}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text-primary">
                      {t.name}
                    </p>
                    <p className="text-xs text-text-secondary">{t.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profile &amp; Preferences</CardTitle>
          <CardDescription>Personalize your name, currency, and timezone</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Full Name</Label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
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
              <div>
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
            <div className="flex justify-end">
              <Button type="submit" isLoading={saving}>
                Save Preferences
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Saved Family &amp; Travel Companions</CardTitle>
          <CardDescription>
            Reuse these profiles quickly when creating new trips
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={addTraveller} className="flex flex-col sm:flex-row gap-2">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Add companion name..."
            />
            <Select
              value={newRelation}
              onChange={(e) => setNewRelation(e.target.value)}
              className="sm:w-40"
            >
              <option value="Family">Family</option>
              <option value="Partner">Partner</option>
              <option value="Friend">Friend</option>
              <option value="Child">Child</option>
              <option value="Colleague">Colleague</option>
            </Select>
            <Button type="submit" variant="secondary">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </form>

          <div className="divide-y divide-[#E7EAE8]">
            {travellers.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <div>
                  <span className="font-medium text-text-primary">{t.name}</span>
                  {t.relationship && (
                    <span className="ml-2 text-xs text-text-secondary">
                      {t.relationship}
                    </span>
                  )}
                </div>
                {!t.is_self && (
                  <button
                    type="button"
                    onClick={() => removeTraveller(t.id)}
                    className="rounded p-1 text-text-secondary hover:text-[#C46B67] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card data-tour="backup-card">
        <CardHeader>
          <CardTitle>Backup, Restore &amp; Download Data</CardTitle>
          <CardDescription>
            Export or restore your full Trip Planner database as JSON (compatible with both online and offline HTML versions), or download CSV spreadsheets
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {IS_DEMO_MODE ? (
            <div className="rounded-xl border border-accent-primary/30 bg-accent-soft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <Lock className="h-5 w-5 text-accent-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-text-primary">
                    Exports &amp; Offline HTML (.zip) are locked in Demo Mode
                  </p>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Purchase the Full Edition to unlock JSON Backup/Restore, CSV exports, unlimited trips, and the standalone Offline HTML package.
                  </p>
                </div>
              </div>
              <a href={getCheckoutUrl()}>
                <Button size="sm">Buy Full Version</Button>
              </a>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" onClick={exportJsonBackup}>
                  <Download className="h-4 w-4" />
                  Backup Full Data (JSON)
                </Button>
                <a
                  href="/downloads/trip-planner-offline.zip"
                  download="trip-planner-offline.zip"
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-border-subtle bg-white px-4 text-sm font-medium text-text-primary hover:bg-bg-primary"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Offline HTML (.zip)</span>
                </a>
                <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-border-subtle bg-white px-4 text-sm font-medium text-text-primary hover:bg-bg-primary cursor-pointer">
                  <Upload className="h-4 w-4" />
                  <span>Restore from Backup (JSON)</span>
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={importJsonBackup}
                  />
                </label>
              </div>

              <div className="border-t border-border-subtle pt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary mr-2">
                  Download CSV:
                </span>
                <Button size="sm" variant="outline" onClick={() => exportCsvTable("trips")}>
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Trips CSV
                </Button>
                <Button size="sm" variant="outline" onClick={() => exportCsvTable("expenses")}>
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Expenses CSV
                </Button>
                <Button size="sm" variant="outline" onClick={() => exportCsvTable("bookings")}>
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Bookings CSV
                </Button>
              </div>
            </>
          )}

          <div className="border-t border-border-subtle pt-4 flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              onClick={() => {
                const id = seedDemoTripInStore();
                toast({ title: "Sample Demo Trip loaded" });
                router.push(`/trips/${id}`);
              }}
            >
              <Sparkles className="h-4 w-4" />
              Load Sample Demo Trip
            </Button>
            <Button variant="danger" onClick={() => setClearOpen(true)}>
              Clear All Local Data
            </Button>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={handleClearAll}
        title="Clear All Local Data"
        description="This will permanently delete all trips, budgets, expenses, bookings, and settings stored in this browser. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Clear Everything"
      />
    </div>
  );
}
