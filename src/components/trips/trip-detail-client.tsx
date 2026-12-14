"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Edit,
  Copy,
  Archive,
  Trash2,
  Clock,
  Wallet,
  Plane,
  ListTodo,
  Luggage,
  CheckSquare,
  FileText,
  StickyNote,
  Scale,
  Receipt,
  LayoutDashboard,
} from "lucide-react";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { updateStore, createId, appendActivity } from "@/lib/local-store";
import { formatCurrency } from "@/lib/utils";
import { roundCurrency } from "@/lib/finance";
import type {
  Trip,
  TripDestination,
  TripMember,
  TravellerProfile,
  TripBudget,
  Expense,
  ExpenseShare,
  ExpensePayment,
  Settlement,
  Booking,
  ItineraryItem,
  TravelBag,
  PackingItem,
  ChecklistTask,
  TravelDocument,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress";
import { Tabs, type TabItem } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { TripFormDialog } from "./trip-form-dialog";
import { DestinationsTab } from "./tabs/destinations-tab";
import { TravellersTab } from "./tabs/travellers-tab";
import { BudgetExpensesTab } from "./tabs/budget-expenses-tab";
import { BookingsTab } from "./tabs/bookings-tab";
import { ItineraryTab } from "./tabs/itinerary-tab";
import { PackingTab } from "./tabs/packing-tab";
import { ChecklistTab } from "./tabs/checklist-tab";
import { DocumentsNotesTab } from "./tabs/documents-notes-tab";

interface TripDetailProps {
  userId: string;
  initialTrip: Trip;
  initialDestinations: TripDestination[];
  initialMembers: TripMember[];
  initialAllTravellers: TravellerProfile[];
  initialTripBudgets: TripBudget[];
  initialExpenses: Expense[];
  initialShares: ExpenseShare[];
  initialPayments: ExpensePayment[];
  initialSettlements: Settlement[];
  initialBookings: Booking[];
  initialItineraries: ItineraryItem[];
  initialBags: TravelBag[];
  initialPackingItems: PackingItem[];
  initialChecklistTasks: ChecklistTask[];
  initialDocuments: TravelDocument[];
}

export function TripDetailClient({
  userId,
  initialTrip,
  initialDestinations,
  initialMembers,
  initialAllTravellers,
  initialTripBudgets,
  initialExpenses,
  initialShares,
  initialPayments,
  initialSettlements,
  initialBookings,
  initialItineraries,
  initialBags,
  initialPackingItems,
  initialChecklistTasks,
  initialDocuments,
}: TripDetailProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [trip, setTrip] = useState<Trip>(initialTrip);
  const [destinations, setDestinations] = useState(initialDestinations);
  const [members, setMembers] = useState(initialMembers);
  const [allTravellers, setAllTravellers] = useState(initialAllTravellers);
  const [tripBudgets, setTripBudgets] = useState(initialTripBudgets);
  const [expenses, setExpenses] = useState(initialExpenses);
  const [shares, setShares] = useState(initialShares);
  const [payments, setPayments] = useState(initialPayments);
  const [settlements, setSettlements] = useState(initialSettlements);
  const [bookings, setBookings] = useState(initialBookings);
  const [itineraries, setItineraries] = useState(initialItineraries);
  const [bags, setBags] = useState(initialBags);
  const [packingItems, setPackingItems] = useState(initialPackingItems);
  const [checklistTasks, setChecklistTasks] = useState(initialChecklistTasks);
  const [documents, setDocuments] = useState(initialDocuments);

  const [activeTab, setActiveTab] = useState(
    searchParams.get("tab") || "overview"
  );
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t) setActiveTab(t);
  }, [searchParams]);

  const now = new Date();
  const nights = Math.max(
    0,
    differenceInCalendarDays(parseISO(trip.end_date), parseISO(trip.start_date))
  );
  const daysUntil = differenceInCalendarDays(parseISO(trip.start_date), now);
  const totalSpent = roundCurrency(
    expenses
      .filter(
        (e) =>
          !e.is_deleted &&
          e.payment_status !== "cancelled" &&
          e.payment_status !== "refunded"
      )
      .reduce((s, e) => s + e.base_amount, 0)
  );
  const packedCount = packingItems.filter((i) => i.is_packed).length;
  const doneChecklist = checklistTasks.filter((t) => t.is_completed).length;

  const tabs: TabItem[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
    { id: "destinations", label: "Destinations", count: destinations.length, icon: <MapPin className="h-3.5 w-3.5" /> },
    { id: "travellers", label: "Travellers", count: members.length, icon: <Users className="h-3.5 w-3.5" /> },
    { id: "budget", label: "Budget", icon: <Wallet className="h-3.5 w-3.5" /> },
    { id: "expenses", label: "Expenses", count: expenses.length, icon: <Receipt className="h-3.5 w-3.5" /> },
    { id: "settlements", label: "Group Split", icon: <Scale className="h-3.5 w-3.5" /> },
    { id: "bookings", label: "Bookings", count: bookings.length, icon: <Plane className="h-3.5 w-3.5" /> },
    { id: "itinerary", label: "Itinerary", count: itineraries.length, icon: <ListTodo className="h-3.5 w-3.5" /> },
    { id: "packing", label: "Packing", count: packingItems.length, icon: <Luggage className="h-3.5 w-3.5" /> },
    { id: "checklists", label: "Checklists", count: checklistTasks.length, icon: <CheckSquare className="h-3.5 w-3.5" /> },
    { id: "documents", label: "Documents", count: documents.length, icon: <FileText className="h-3.5 w-3.5" /> },
    { id: "notes", label: "Notes", icon: <StickyNote className="h-3.5 w-3.5" /> },
  ];

  async function duplicateTrip() {
    const nowIso = new Date().toISOString();
    const copyTrip: Trip = {
      ...trip,
      id: createId(),
      name: `${trip.name} (Copy)`,
      status: "planning",
      is_demo: false,
      archived_at: null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    updateStore((prev) =>
      appendActivity(
        { ...prev, trips: [copyTrip, ...prev.trips] },
        `Duplicated trip "${trip.name}"`,
        "trip",
        copyTrip.id,
        "created"
      )
    );
    toast({ title: "Trip duplicated" });
    router.push(`/trips/${copyTrip.id}`);
  }

  async function archiveTrip() {
    const archivedAt = new Date().toISOString();
    updateStore((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === trip.id ? { ...t, archived_at: archivedAt } : t
      ),
    }));
    toast({ title: "Trip archived" });
    router.push("/trips");
  }

  async function deleteTrip() {
    setDeleting(true);
    try {
      updateStore((prev) => ({
        ...prev,
        trips: prev.trips.filter((t) => t.id !== trip.id),
        destinations: prev.destinations.filter((d) => d.trip_id !== trip.id),
        tripMembers: prev.tripMembers.filter((m) => m.trip_id !== trip.id),
        tripBudgets: prev.tripBudgets.filter((b) => b.trip_id !== trip.id),
        bookings: prev.bookings.filter((b) => b.trip_id !== trip.id),
        expenses: prev.expenses.filter((e) => e.trip_id !== trip.id),
        settlements: prev.settlements.filter((s) => s.trip_id !== trip.id),
        itineraries: prev.itineraries.filter((i) => i.trip_id !== trip.id),
        bags: prev.bags.filter((b) => b.trip_id !== trip.id),
        packingItems: prev.packingItems.filter((p) => p.trip_id !== trip.id),
        checklistTasks: prev.checklistTasks.filter((c) => c.trip_id !== trip.id),
        documents: prev.documents.filter((d) => d.trip_id !== trip.id),
      }));
      toast({ title: "Trip deleted" });
      router.push("/trips");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/trips"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Trips
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
              {trip.name}
            </h1>
            <Badge variant="teal">{trip.status}</Badge>
            {trip.is_demo && <Badge variant="terracotta">Demo Data</Badge>}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-text-secondary">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-accent-primary" />
              {trip.main_destination}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {format(parseISO(trip.start_date), "MMM d")} –{" "}
              {format(parseISO(trip.end_date), "MMM d, yyyy")} ({nights + 1}d /{" "}
              {nights}n)
            </span>
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {members.length || trip.traveller_count} travellers
            </span>
            {daysUntil > 0 && trip.status !== "completed" && (
              <span className="flex items-center gap-1 font-semibold text-accent-primary">
                <Clock className="h-3.5 w-3.5" />
                {daysUntil} days until departure
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditOpen(true)}>
            <Edit className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button size="sm" variant="outline" onClick={duplicateTrip}>
            <Copy className="h-3.5 w-3.5" />
            Duplicate
          </Button>
          <Button size="sm" variant="outline" onClick={archiveTrip}>
            <Archive className="h-3.5 w-3.5" />
            Archive
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      <Tabs items={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === "overview" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-l-4 border-l-accent-primary">
            <CardContent className="p-4 space-y-2">
              <p className="text-xs font-semibold uppercase text-text-secondary">
                Budget Utilization
              </p>
              <p className="text-xl font-bold text-text-primary">
                {formatCurrency(totalSpent, trip.currency)}
              </p>
              <ProgressBar
                value={totalSpent}
                max={trip.estimated_budget || 1}
              />
              <p className="text-xs text-text-secondary">
                of {formatCurrency(trip.estimated_budget, trip.currency)} target
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-accent-secondary">
            <CardContent className="p-4 space-y-2">
              <p className="text-xs font-semibold uppercase text-text-secondary">
                Bookings &amp; Stops
              </p>
              <p className="text-xl font-bold text-text-primary">
                {bookings.length} bookings
              </p>
              <p className="text-xs text-text-secondary">
                {destinations.length} destinations • {itineraries.length}{" "}
                activities
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-accent-primary">
            <CardContent className="p-4 space-y-2">
              <p className="text-xs font-semibold uppercase text-text-secondary">
                Packing Progress
              </p>
              <p className="text-xl font-bold text-text-primary">
                {packingItems.length > 0
                  ? `${Math.round((packedCount / packingItems.length) * 100)}%`
                  : "0%"}
              </p>
              <ProgressBar
                value={packedCount}
                max={packingItems.length || 1}
              />
              <p className="text-xs text-text-secondary">
                {packedCount}/{packingItems.length} items packed
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-accent-secondary">
            <CardContent className="p-4 space-y-2">
              <p className="text-xs font-semibold uppercase text-text-secondary">
                Checklist Progress
              </p>
              <p className="text-xl font-bold text-text-primary">
                {checklistTasks.length > 0
                  ? `${Math.round(
                      (doneChecklist / checklistTasks.length) * 100
                    )}%`
                  : "0%"}
              </p>
              <ProgressBar
                value={doneChecklist}
                max={checklistTasks.length || 1}
              />
              <p className="text-xs text-text-secondary">
                {doneChecklist}/{checklistTasks.length} tasks done
              </p>
            </CardContent>
          </Card>

          {trip.description && (
            <Card className="sm:col-span-2 lg:col-span-4">
              <CardContent className="p-5">
                <h3 className="text-sm font-semibold text-text-primary">
                  About This Trip
                </h3>
                <p className="mt-1.5 text-sm text-text-secondary">
                  {trip.description}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeTab === "destinations" && (
        <DestinationsTab
          tripId={trip.id}
          userId={userId}
          destinations={destinations}
          setDestinations={setDestinations}
        />
      )}

      {activeTab === "travellers" && (
        <TravellersTab
          tripId={trip.id}
          userId={userId}
          currency={trip.currency}
          members={members}
          setMembers={setMembers}
          allTravellers={allTravellers}
          setAllTravellers={setAllTravellers}
          expenses={expenses}
          shares={shares}
          settlements={settlements}
        />
      )}

      {(activeTab === "budget" ||
        activeTab === "expenses" ||
        activeTab === "settlements") && (
        <BudgetExpensesTab
          trip={trip}
          userId={userId}
          tripBudgets={tripBudgets}
          setTripBudgets={setTripBudgets}
          members={members}
          expenses={expenses}
          setExpenses={setExpenses}
          shares={shares}
          setShares={setShares}
          payments={payments}
          setPayments={setPayments}
          settlements={settlements}
          setSettlements={setSettlements}
          mode={activeTab}
        />
      )}

      {activeTab === "bookings" && (
        <BookingsTab
          trip={trip}
          userId={userId}
          bookings={bookings}
          setBookings={setBookings}
        />
      )}

      {activeTab === "itinerary" && (
        <ItineraryTab
          trip={trip}
          userId={userId}
          items={itineraries}
          setItems={setItineraries}
          bookings={bookings}
        />
      )}

      {activeTab === "packing" && (
        <PackingTab
          tripId={trip.id}
          userId={userId}
          members={members}
          bags={bags}
          setBags={setBags}
          items={packingItems}
          setItems={setPackingItems}
        />
      )}

      {activeTab === "checklists" && (
        <ChecklistTab
          trip={trip}
          userId={userId}
          members={members}
          tasks={checklistTasks}
          setTasks={setChecklistTasks}
        />
      )}

      {(activeTab === "documents" || activeTab === "notes") && (
        <DocumentsNotesTab
          trip={trip}
          userId={userId}
          documents={documents}
          setDocuments={setDocuments}
          mode={activeTab}
          onNotesSaved={(n) => setTrip((prev) => ({ ...prev, notes: n }))}
        />
      )}

      <TripFormDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        userId={userId}
        defaultCurrency={trip.currency}
        initialTrip={trip}
        onSaved={(updated) => setTrip(updated)}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={deleteTrip}
        title="Delete Trip"
        description={`Are you sure you want to permanently delete "${trip.name}" and all its destinations, expenses, bookings, and itinerary items?`}
        confirmLabel="Delete Trip"
        isLoading={deleting}
      />
    </div>
  );
}
