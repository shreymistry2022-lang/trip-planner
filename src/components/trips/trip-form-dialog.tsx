"use client";

import React, { useState, useEffect } from "react";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { Image as ImageIcon, Upload, AlertCircle } from "lucide-react";
import {
  loadStore,
  updateStore,
  createId,
  appendActivity,
  LOCAL_USER_ID,
} from "@/lib/local-store";
import { IS_DEMO_MODE, DEMO_MAX_CUSTOM_TRIPS } from "@/lib/demo-mode";
import {
  SUPPORTED_CURRENCIES,
  TRIP_STATUSES,
  TRIP_TYPES,
} from "@/lib/constants";
import { tripSchema } from "@/lib/validations";
import type { Trip } from "@/types/database";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

interface TripFormDialogProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  defaultCurrency: string;
  initialTrip?: Trip | null;
  prefill?: {
    main_destination?: string;
    estimated_budget?: number;
    description?: string;
  };
  onSaved: (trip: Trip) => void;
}

export function TripFormDialog({
  open,
  onClose,
  userId,
  defaultCurrency,
  initialTrip,
  prefill,
  onSaved,
}: TripFormDialogProps) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [tripType, setTripType] = useState<Trip["trip_type"]>("solo");
  const [status, setStatus] = useState<Trip["status"]>("planning");
  const [mainDestination, setMainDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [travellerCount, setTravellerCount] = useState("1");
  const [currency, setCurrency] = useState(defaultCurrency || "USD");
  const [estimatedBudget, setEstimatedBudget] = useState("0");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [imgPreviewError, setImgPreviewError] = useState(false);
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    setError(null);
    setImgPreviewError(false);
    if (initialTrip) {
      setName(initialTrip.name);
      setTripType(initialTrip.trip_type);
      setStatus(initialTrip.status);
      setMainDestination(initialTrip.main_destination);
      setStartDate(initialTrip.start_date);
      setEndDate(initialTrip.end_date);
      setTravellerCount(String(initialTrip.traveller_count));
      setCurrency(initialTrip.currency);
      setEstimatedBudget(String(initialTrip.estimated_budget));
      setCoverImageUrl(initialTrip.cover_image_url || "");
      setDescription(initialTrip.description || "");
      setNotes(initialTrip.notes || "");
    } else {
      setName(
        prefill?.main_destination ? `${prefill.main_destination} Trip` : ""
      );
      setTripType("solo");
      setStatus("planning");
      setMainDestination(prefill?.main_destination || "");
      setStartDate("");
      setEndDate("");
      setTravellerCount("1");
      setCurrency(defaultCurrency || "USD");
      setEstimatedBudget(String(prefill?.estimated_budget ?? 0));
      setCoverImageUrl("");
      setDescription(prefill?.description || "");
      setNotes("");
    }
  }, [open, initialTrip, prefill, defaultCurrency]);

  const durationInfo = React.useMemo(() => {
    if (!startDate || !endDate) return null;
    try {
      const nights = differenceInCalendarDays(
        parseISO(endDate),
        parseISO(startDate)
      );
      if (nights < 0) return null;
      return { nights, days: nights + 1 };
    } catch {
      return null;
    }
  }, [startDate, endDate]);

  async function handleImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      toast({
        title: "Image too large",
        description: "Please choose an image under 1.5 MB.",
        type: "error",
      });
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCoverImageUrl(String(reader.result));
      setImgPreviewError(false);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = tripSchema.safeParse({
      name,
      trip_type: tripType,
      status,
      main_destination: mainDestination,
      start_date: startDate,
      end_date: endDate,
      traveller_count: travellerCount,
      currency,
      estimated_budget: estimatedBudget,
      cover_image_url: coverImageUrl.trim() || null,
      description: description || null,
      notes: notes || null,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Please check all fields");
      return;
    }

    if (!initialTrip && IS_DEMO_MODE) {
      const customCount = loadStore().trips.filter(
        (t) => !t.is_demo && !t.archived_at
      ).length;
      if (customCount >= DEMO_MAX_CUSTOM_TRIPS) {
        setError(
          `Demo mode is limited to ${DEMO_MAX_CUSTOM_TRIPS} custom trip. Purchase the Full Edition to create unlimited trips.`
        );
        return;
      }
    }

    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      if (initialTrip) {
        const updatedTrip: Trip = {
          ...initialTrip,
          ...parsed.data,
          cover_image_url: parsed.data.cover_image_url || null,
          description: parsed.data.description || null,
          notes: parsed.data.notes || null,
          updated_at: nowIso,
        };
        updateStore((prev) =>
          appendActivity(
            {
              ...prev,
              trips: prev.trips.map((t) =>
                t.id === initialTrip.id ? updatedTrip : t
              ),
            },
            `Updated trip "${updatedTrip.name}"`,
            "trip",
            updatedTrip.id,
            "updated"
          )
        );
        toast({ title: "Trip updated" });
        onSaved(updatedTrip);
      } else {
        const newTrip: Trip = {
          id: createId(),
          user_id: userId || LOCAL_USER_ID,
          ...parsed.data,
          cover_image_url: parsed.data.cover_image_url || null,
          description: parsed.data.description || null,
          notes: parsed.data.notes || null,
          is_demo: false,
          archived_at: null,
          created_at: nowIso,
          updated_at: nowIso,
        };
        updateStore((prev) =>
          appendActivity(
            {
              ...prev,
              trips: [newTrip, ...prev.trips],
            },
            `Planned new trip "${newTrip.name}"`,
            "trip",
            newTrip.id,
            "created"
          )
        );
        toast({ title: "Trip created!" });
        onSaved(newTrip);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save trip");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={initialTrip ? "Edit Trip" : "Plan a New Trip"}
      description="Set your destination, dates, travellers, and estimated budget."
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-[#C46B67]/40 bg-[#FAECEB] px-3.5 py-2.5 text-sm text-[#C46B67]">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="trip-name">Trip Name</Label>
            <Input
              id="trip-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Summer in Kyoto & Tokyo"
            />
          </div>

          <div>
            <Label htmlFor="trip-dest">Main Destination</Label>
            <Input
              id="trip-dest"
              required
              value={mainDestination}
              onChange={(e) => setMainDestination(e.target.value)}
              placeholder="e.g. Japan"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="trip-type">Trip Type</Label>
              <Select
                id="trip-type"
                value={tripType}
                onChange={(e) =>
                  setTripType(e.target.value as Trip["trip_type"])
                }
              >
                {TRIP_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="trip-status">Status</Label>
              <Select
                id="trip-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as Trip["status"])}
              >
                {TRIP_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="trip-start">Start Date</Label>
            <Input
              id="trip-start"
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="trip-end">End Date</Label>
            <Input
              id="trip-end"
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          {durationInfo && (
            <div className="sm:col-span-2 rounded-xl bg-accent-soft px-3.5 py-2 text-xs font-medium text-accent-primary">
              Calculated duration: {durationInfo.days} day
              {durationInfo.days !== 1 ? "s" : ""} / {durationInfo.nights} night
              {durationInfo.nights !== 1 ? "s" : ""}
            </div>
          )}

          <div>
            <Label htmlFor="trip-travellers">Number of Travellers</Label>
            <Input
              id="trip-travellers"
              type="number"
              min="1"
              required
              value={travellerCount}
              onChange={(e) => setTravellerCount(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="trip-currency">Currency</Label>
              <Select
                id="trip-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="trip-budget">Estimated Budget</Label>
              <Input
                id="trip-budget"
                type="number"
                min="0"
                step="0.01"
                value={estimatedBudget}
                onChange={(e) => setEstimatedBudget(e.target.value)}
              />
            </div>
          </div>

          <div className="sm:col-span-2 space-y-2">
            <Label htmlFor="trip-cover">Cover Image (Paste Direct URL or Upload)</Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                id="trip-cover"
                value={coverImageUrl}
                onChange={(e) => {
                  setCoverImageUrl(e.target.value);
                  setImgPreviewError(false);
                }}
                placeholder="https://images.unsplash.com/photo-..."
              />
              <label className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border-subtle bg-surface px-4 text-xs font-semibold text-text-primary hover:bg-bg-primary cursor-pointer">
                <Upload className="h-3.5 w-3.5 text-accent-primary" />
                <span>Upload Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageFile}
                />
              </label>
            </div>

            {coverImageUrl.trim() && (
              <div className="rounded-xl border border-border-subtle bg-bg-primary p-2.5">
                {imgPreviewError ? (
                  <div className="flex items-start gap-2 text-xs text-[#C46B67]">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      Could not load image from this URL. Make sure you pasted a
                      direct image link (not a webpage link), or use{" "}
                      <strong>Upload Photo</strong> instead.
                    </span>
                  </div>
                ) : (
                  <div className="relative h-28 w-full overflow-hidden rounded-lg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={coverImageUrl.trim()}
                      alt="Cover preview"
                      referrerPolicy="no-referrer"
                      onError={() => setImgPreviewError(true)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="trip-desc">Description</Label>
            <Textarea
              id="trip-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this trip about?"
            />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="trip-notes">Notes (Optional)</Label>
            <Textarea
              id="trip-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Visa reminders, flight preferences, etc."
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saving}>
            {initialTrip ? "Save Changes" : "Create Trip"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
