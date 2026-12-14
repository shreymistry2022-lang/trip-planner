"use client";

import React, { useState } from "react";
import { Users, Plus, Trash2, UserPlus } from "lucide-react";
import { updateStore, createId } from "@/lib/local-store";
import { formatCurrency, getInitials } from "@/lib/utils";
import { calculateGroupSettlements } from "@/lib/finance";
import type {
  TravellerProfile,
  TripMember,
  Expense,
  ExpenseShare,
  Settlement,
} from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

export function TravellersTab({
  tripId,
  userId,
  currency,
  members,
  setMembers,
  allTravellers,
  setAllTravellers,
  expenses,
  shares,
  settlements,
}: {
  tripId: string;
  userId: string;
  currency: string;
  members: TripMember[];
  setMembers: React.Dispatch<React.SetStateAction<TripMember[]>>;
  allTravellers: TravellerProfile[];
  setAllTravellers: React.Dispatch<React.SetStateAction<TravellerProfile[]>>;
  expenses: Expense[];
  shares: ExpenseShare[];
  settlements: Settlement[];
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [selectedId, setSelectedId] = useState("");
  const [role, setRole] = useState("traveller");
  const [responsibility, setResponsibility] = useState("");
  const [newName, setNewName] = useState("");
  const [newRelation, setNewRelation] = useState("Friend");
  const [newEmail, setNewEmail] = useState("");
  const [saving, setSaving] = useState(false);

  const memberIds = new Set(members.map((m) => m.traveller_id));
  const availableSaved = allTravellers.filter((t) => !memberIds.has(t.id));

  const tripTravellers = members
    .map((m) => m.traveller)
    .filter((t): t is TravellerProfile => Boolean(t));

  const { balances } = calculateGroupSettlements({
    travellers: tripTravellers.map((t) => ({ id: t.id, name: t.name })),
    expenses,
    shares,
    settlements,
  });

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      let travellerId = selectedId;
      let travellerObj = allTravellers.find((t) => t.id === selectedId);

      if (mode === "new" || availableSaved.length === 0) {
        if (!newName.trim()) {
          toast({ title: "Enter traveller name", type: "error" });
          setSaving(false);
          return;
        }
        const created: TravellerProfile = {
          id: createId(),
          user_id: userId,
          name: newName.trim(),
          avatar_url: null,
          email: newEmail.trim() || null,
          phone: null,
          relationship: newRelation,
          group_label: null,
          notes: null,
          is_self: false,
          created_at: nowIso,
          updated_at: nowIso,
        };
        travellerId = created.id;
        travellerObj = created;
        updateStore((prev) => ({
          ...prev,
          travellers: [...prev.travellers, created],
        }));
        setAllTravellers((prev) => [...prev, created]);
      }

      if (!travellerId) {
        toast({ title: "Select a traveller", type: "error" });
        setSaving(false);
        return;
      }

      const memberRow: TripMember = {
        id: createId(),
        trip_id: tripId,
        traveller_id: travellerId,
        user_id: userId,
        role,
        responsibility: responsibility.trim() || null,
        created_at: nowIso,
      };
      updateStore((prev) => ({
        ...prev,
        tripMembers: [...prev.tripMembers, memberRow],
      }));

      setMembers((prev) => [
        ...prev,
        { ...memberRow, traveller: travellerObj },
      ]);
      toast({ title: "Traveller added to trip" });
      setOpen(false);
      setNewName("");
      setNewEmail("");
      setResponsibility("");
      setSelectedId("");
    } finally {
      setSaving(false);
    }
  }

  async function removeMember(memberId: string) {
    updateStore((prev) => ({
      ...prev,
      tripMembers: prev.tripMembers.filter((m) => m.id !== memberId),
    }));
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
    toast({ title: "Traveller removed from trip" });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-text-primary">
            Trip Travellers ({members.length})
          </h3>
          <p className="text-xs text-text-secondary">
            Add family, friends, or solo profiles to track shares, packing, and responsibilities.
          </p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}>
          <UserPlus className="h-4 w-4" />
          Add Traveller
        </Button>
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No travellers assigned yet"
          description="Add yourself and your travel companions to split expenses, assign packing items, and track settlements."
          actionLabel="Add Traveller"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {members.map((m) => {
            const t = m.traveller;
            if (!t) return null;
            const bal = balances.find((b) => b.travellerId === t.id);

            return (
              <Card key={m.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent-primary">
                        {getInitials(t.name)}
                      </span>
                      <div>
                        <p className="font-semibold text-text-primary">{t.name}</p>
                        <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                          <span>{t.relationship || "Traveller"}</span>
                          {m.role && <Badge variant="outline">{m.role}</Badge>}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeMember(m.id)}
                      className="rounded p-1 text-text-secondary hover:text-[#C46B67] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {m.responsibility && (
                    <p className="text-xs text-text-secondary">
                      Responsibility: <strong className="text-text-primary">{m.responsibility}</strong>
                    </p>
                  )}

                  {bal && (
                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-bg-primary p-2.5 text-[11px]">
                      <div>
                        <p className="text-text-secondary">Paid</p>
                        <p className="font-semibold text-text-primary">
                          {formatCurrency(bal.totalPaid, currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-text-secondary">Share</p>
                        <p className="font-semibold text-text-primary">
                          {formatCurrency(bal.totalShare, currency)}
                        </p>
                      </div>
                      <div>
                        <p className="text-text-secondary">Net</p>
                        <p
                          className={`font-semibold ${
                            bal.netBalance > 0
                              ? "text-[#43876E]"
                              : bal.netBalance < 0
                              ? "text-[#C46B67]"
                              : "text-text-primary"
                          }`}
                        >
                          {bal.netBalance >= 0 ? "+" : ""}
                          {formatCurrency(bal.netBalance, currency)}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Add Traveller to Trip"
        maxWidth="md"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          {availableSaved.length > 0 && (
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={mode === "existing" ? "primary" : "outline"}
                onClick={() => setMode("existing")}
              >
                Saved Profile
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mode === "new" ? "primary" : "outline"}
                onClick={() => setMode("new")}
              >
                <Plus className="h-3.5 w-3.5" />
                Create New
              </Button>
            </div>
          )}

          {mode === "existing" && availableSaved.length > 0 ? (
            <div>
              <Label>Select Saved Traveller</Label>
              <Select
                required
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                <option value="">Choose a traveller...</option>
                {availableSaved.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} {t.relationship ? `(${t.relationship})` : ""}
                  </option>
                ))}
              </Select>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>Name</Label>
                <Input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Jordan Smith"
                />
              </div>
              <div>
                <Label>Relationship / Group</Label>
                <Select
                  value={newRelation}
                  onChange={(e) => setNewRelation(e.target.value)}
                >
                  <option value="Self">Self</option>
                  <option value="Partner">Partner</option>
                  <option value="Family">Family</option>
                  <option value="Friend">Friend</option>
                  <option value="Child">Child</option>
                  <option value="Colleague">Colleague</option>
                </Select>
              </div>
              <div>
                <Label>Email (Optional)</Label>
                <Input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="jordan@example.com"
                />
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Trip Role</Label>
              <Select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="organizer">Organizer</option>
                <option value="traveller">Traveller</option>
                <option value="child">Child</option>
                <option value="guest">Guest</option>
              </Select>
            </div>
            <div>
              <Label>Responsibility (Optional)</Label>
              <Input
                value={responsibility}
                onChange={(e) => setResponsibility(e.target.value)}
                placeholder="e.g. Hotel bookings"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Add to Trip
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
