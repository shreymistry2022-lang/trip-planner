"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Compass, ArrowRight, ArrowLeft, CheckCircle2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const TOUR_STORAGE_KEY = "trip_planner_tour_seen_v1";

interface SpotlightStop {
  id: string;
  route: string;
  selector: string;
  title: string;
  description: string;
  placement?: "bottom" | "top" | "left" | "right";
}

const TOUR_STOPS: SpotlightStop[] = [
  {
    id: "overview",
    route: "/dashboard",
    selector: '[data-tour="overview-hero"]',
    title: "Overview Dashboard",
    description:
      "This is your travel command center: featured trips, countdowns, monthly wallet, and live spending analytics.",
    placement: "bottom",
  },
  {
    id: "quick-add",
    route: "/dashboard",
    selector: '[data-tour="quick-add-btn"]',
    title: "Quick Add Anything",
    description:
      "Record expenses, plan a new trip, or add a booking from anywhere using the Quick Add menu.",
    placement: "bottom",
  },
  {
    id: "budgets",
    route: "/budgets",
    selector: '[data-tour="budgets-header"]',
    title: "Monthly Budget & Expenses",
    description:
      "Plan your monthly travel budget separately from trip budgets, track spending, and export CSVs.",
    placement: "bottom",
  },
  {
    id: "goals",
    route: "/goals",
    selector: '[data-tour="goals-header"]',
    title: "Travel Goals & Bucket List",
    description:
      "Save gradually for future destinations and convert any travel goal directly into a planned trip.",
    placement: "bottom",
  },
  {
    id: "calendar",
    route: "/calendar",
    selector: '[data-tour="calendar-view"]',
    title: "Travel Calendar",
    description:
      "See upcoming trips, flight/hotel bookings, itinerary activities, and checklist deadlines at a glance.",
    placement: "top",
  },
  {
    id: "backup",
    route: "/settings",
    selector: '[data-tour="backup-card"]',
    title: "Backup & Offline Edition",
    description:
      "Your data is stored on this device. Save JSON backups, restore anytime, or download the Offline HTML (.zip).",
    placement: "top",
  },
];

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function WebTour({
  externalOpen,
  onExternalClose,
}: {
  externalOpen: boolean;
  onExternalClose: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [autoOpen, setAutoOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [completedModal, setCompletedModal] = useState(false);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);

  useEffect(() => {
    try {
      const seen = window.localStorage.getItem(TOUR_STORAGE_KEY);
      if (!seen) setAutoOpen(true);
    } catch {
      // ignore
    }
  }, []);

  const isActive = externalOpen || autoOpen;
  const currentStop = TOUR_STOPS[stepIdx];

  const measureTarget = useCallback(() => {
    if (!isActive || completedModal || !currentStop) return;
    const el = document.querySelector(currentStop.selector);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setTargetRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    });
  }, [isActive, completedModal, currentStop]);

  // Navigate to stop's route when step changes
  useEffect(() => {
    if (!isActive || completedModal || !currentStop) return;
    if (pathname !== currentStop.route) {
      router.push(currentStop.route);
    }
  }, [isActive, completedModal, currentStop, pathname, router]);

  // Measure target element after route/render settles
  useEffect(() => {
    if (!isActive || completedModal) return;
    const t1 = setTimeout(measureTarget, 120);
    const t2 = setTimeout(measureTarget, 450);
    window.addEventListener("resize", measureTarget);
    window.addEventListener("scroll", measureTarget, true);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener("resize", measureTarget);
      window.removeEventListener("scroll", measureTarget, true);
    };
  }, [isActive, completedModal, stepIdx, pathname, measureTarget]);

  function finishAndClose(goDashboard = false) {
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, "1");
    } catch {
      // ignore
    }
    setAutoOpen(false);
    setCompletedModal(false);
    setStepIdx(0);
    onExternalClose();
    if (goDashboard) {
      router.push("/dashboard");
    }
  }

  function handleNext() {
    if (stepIdx < TOUR_STOPS.length - 1) {
      setStepIdx((s) => s + 1);
    } else {
      setCompletedModal(true);
    }
  }

  if (!isActive) return null;

  if (completedModal) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
        <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface p-7 text-center shadow-2xl space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent-primary">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-text-secondary">
            Tour Complete
          </p>
          <h2 className="font-editorial text-2xl text-text-primary">
            You know your way around
          </h2>
          <p className="text-sm text-text-secondary">
            Start by creating your first trip, setting a monthly travel budget,
            or loading sample demo data to explore.
          </p>
          <div className="pt-2 flex justify-center gap-2">
            <Button onClick={() => finishAndClose(true)}>
              Start Planning
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Compute popover position near highlighted element
  const popoverWidth = 340;
  let popTop = 100;
  let popLeft = 24;

  if (typeof window !== "undefined") {
    if (targetRect) {
      const spaceBelow =
        window.innerHeight - (targetRect.top + targetRect.height);
      if (spaceBelow > 230) {
        popTop = targetRect.top + targetRect.height + 14;
      } else if (targetRect.top > 230) {
        popTop = Math.max(16, targetRect.top - 220);
      } else {
        popTop = Math.max(16, window.innerHeight - 250);
      }
      popLeft = Math.min(
        Math.max(16, targetRect.left),
        window.innerWidth - popoverWidth - 16
      );
    } else {
      popTop = Math.max(80, window.innerHeight / 2 - 120);
      popLeft = Math.max(16, window.innerWidth / 2 - popoverWidth / 2);
    }
  }

  const pad = 6;

  return (
    <div className="fixed inset-0 z-[70] pointer-events-auto">
      {/* Dark Spotlight Backdrop */}
      {targetRect ? (
        <div
          className="fixed rounded-2xl pointer-events-none transition-all duration-300"
          style={{
            top: targetRect.top - pad,
            left: targetRect.left - pad,
            width: targetRect.width + pad * 2,
            height: targetRect.height + pad * 2,
            boxShadow: "0 0 0 9999px rgba(17, 24, 39, 0.55)",
            border: "2px solid #FFFFFF",
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-black/55" />
      )}

      {/* Floating Tour Card */}
      <div
        className="fixed z-10 w-[340px] max-w-[calc(100vw-32px)] rounded-2xl border border-border-subtle bg-surface p-4 shadow-2xl transition-all duration-300"
        style={{ top: popTop, left: popLeft }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-primary">
              <Compass className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                Tour Guide • Step {stepIdx + 1} of {TOUR_STOPS.length}
              </p>
              <h3 className="text-sm font-bold text-text-primary">
                {currentStop.title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => finishAndClose(false)}
            aria-label="Close tour"
            className="rounded p-1 text-text-secondary hover:bg-bg-primary cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-text-secondary">
          {currentStop.description}
        </p>

        {/* Progress dots */}
        <div className="mt-3 flex items-center gap-1.5">
          {TOUR_STOPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStepIdx(idx)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === stepIdx
                  ? "w-5 bg-accent-primary"
                  : idx < stepIdx
                  ? "w-2 bg-accent-primary/50"
                  : "w-2 bg-border-subtle"
              }`}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border-subtle pt-3">
          <button
            type="button"
            onClick={() => finishAndClose(false)}
            className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Skip Tour
          </button>
          <div className="flex items-center gap-1.5">
            {stepIdx > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setStepIdx((s) => s - 1)}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
            )}
            <Button size="sm" onClick={handleNext}>
              {stepIdx === TOUR_STOPS.length - 1 ? "Finish" : "Next"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
