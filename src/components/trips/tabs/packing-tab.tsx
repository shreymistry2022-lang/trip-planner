"use client";

import React, { useState, useMemo } from "react";
import {
  Luggage,
  Plus,
  Search,
  Trash2,
  CheckSquare,
  Square,
  AlertTriangle,
} from "lucide-react";
import { updateStore, createId } from "@/lib/local-store";
import { DEFAULT_PACKING_CATEGORIES } from "@/lib/constants";
import type { PackingItem, TravelBag, TripMember } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

export function PackingTab({
  tripId,
  userId,
  members,
  bags,
  setBags,
  items,
  setItems,
}: {
  tripId: string;
  userId: string;
  members: TripMember[];
  bags: TravelBag[];
  setBags: React.Dispatch<React.SetStateAction<TravelBag[]>>;
  items: PackingItem[];
  setItems: React.Dispatch<React.SetStateAction<PackingItem[]>>;
}) {
  const { toast } = useToast();
  const [whereQuery, setWhereQuery] = useState("");
  const [itemOpen, setItemOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Item form
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState<string>(
    DEFAULT_PACKING_CATEGORIES[0]
  );
  const [qty, setQty] = useState("1");
  const [travellerId, setTravellerId] = useState("");
  const [bagId, setBagId] = useState("");
  const [priority, setPriority] = useState<PackingItem["priority"]>("medium");

  // Bag form
  const [bagName, setBagName] = useState("");
  const [bagType, setBagType] = useState("carry_on");
  const [bagOwner, setBagOwner] = useState("");

  const travellers = useMemo(
    () =>
      members
        .map((m) => m.traveller)
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [members]
  );

  const packedCount = items.filter((i) => i.is_packed).length;
  const pct =
    items.length > 0 ? Math.round((packedCount / items.length) * 100) : 0;

  const filteredItems = useMemo(() => {
    if (!whereQuery.trim()) return items;
    const q = whereQuery.toLowerCase();
    return items.filter((i) => i.item_name.toLowerCase().includes(q));
  }, [items, whereQuery]);

  const duplicateWarning = useMemo(() => {
    if (!itemName.trim()) return false;
    return items.some(
      (i) => i.item_name.toLowerCase() === itemName.trim().toLowerCase()
    );
  }, [items, itemName]);

  async function handleAddBag(e: React.FormEvent) {
    e.preventDefault();
    if (!bagName.trim()) return;
    setSaving(true);
    try {
      const data: TravelBag = {
        id: createId(),
        trip_id: tripId,
        user_id: userId,
        traveller_id: bagOwner || null,
        name: bagName.trim(),
        bag_type: bagType,
        color: null,
        notes: null,
      };
      updateStore((prev) => ({ ...prev, bags: [...prev.bags, data] }));
      setBags((prev) => [...prev, data]);
      toast({ title: "Bag added" });
      setBagOpen(false);
      setBagName("");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!itemName.trim()) return;
    setSaving(true);
    try {
      const data: PackingItem = {
        id: createId(),
        trip_id: tripId,
        user_id: userId,
        traveller_id: travellerId || null,
        bag_id: bagId || null,
        category_name: category,
        item_name: itemName.trim(),
        quantity: parseInt(qty, 10) || 1,
        is_packed: false,
        priority,
        notes: null,
      };
      updateStore((prev) => ({
        ...prev,
        packingItems: [...prev.packingItems, data],
      }));
      setItems((prev) => [...prev, data]);
      toast({ title: "Packing item added" });
      setItemOpen(false);
      setItemName("");
      setQty("1");
    } finally {
      setSaving(false);
    }
  }

  async function togglePacked(item: PackingItem) {
    const next = !item.is_packed;
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_packed: next } : i))
    );
    updateStore((prev) => ({
      ...prev,
      packingItems: prev.packingItems.map((i) =>
        i.id === item.id ? { ...i, is_packed: next } : i
      ),
    }));
  }

  async function removeItem(id: string) {
    updateStore((prev) => ({
      ...prev,
      packingItems: prev.packingItems.filter((i) => i.id !== id),
    }));
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  return (
    <div className="space-y-5">
      {/* Progress & Where's My Item */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardContent className="p-4 space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-text-primary">
                Packing Progress
              </span>
              <span className="font-bold text-accent-primary">{pct}%</span>
            </div>
            <ProgressBar value={packedCount} max={items.length || 1} />
            <p className="text-xs text-text-secondary">
              {packedCount} of {items.length} items packed • {bags.length} bags
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardContent className="p-4 space-y-2">
            <Label className="mb-1">Where&apos;s My Item? (Global Trip Search)</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
              <Input
                value={whereQuery}
                onChange={(e) => setWhereQuery(e.target.value)}
                placeholder="Search e.g. Passport, Charger, Adapter..."
                className="pl-9"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {bags.map((b) => (
            <Badge key={b.id} variant="teal">
              <Luggage className="h-3 w-3" />
              {b.name}
            </Badge>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setBagOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Bag
          </Button>
          <Button size="sm" onClick={() => setItemOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Item
          </Button>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={<Luggage className="h-6 w-6" />}
          title={whereQuery ? "No matching items" : "No packing items yet"}
          description={
            whereQuery
              ? `No items matched "${whereQuery}" in this trip.`
              : "Create bags and add packing items for each traveller."
          }
          actionLabel="Add Packing Item"
          onAction={() => setItemOpen(true)}
        />
      ) : (
        <div className="space-y-2">
          {filteredItems.map((item) => {
            const owner = travellers.find((t) => t.id === item.traveller_id);
            const bag = bags.find((b) => b.id === item.bag_id);
            return (
              <Card key={item.id}>
                <CardContent className="p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => togglePacked(item)}
                      className="text-accent-primary cursor-pointer"
                    >
                      {item.is_packed ? (
                        <CheckSquare className="h-5 w-5 text-[#43876E]" />
                      ) : (
                        <Square className="h-5 w-5 text-[#9BA3AA]" />
                      )}
                    </button>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-medium ${
                            item.is_packed
                              ? "line-through text-text-secondary"
                              : "text-text-primary"
                          }`}
                        >
                          {item.item_name} × {item.quantity}
                        </span>
                        <Badge variant="outline">{item.category_name}</Badge>
                        {item.is_packed ? (
                          <Badge variant="success">Packed</Badge>
                        ) : (
                          <Badge variant="warning">Unpacked</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-text-secondary">
                        Traveller: {owner?.name || "Unassigned"} • Bag:{" "}
                        {bag?.name || "Unassigned"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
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

      {/* Add Bag Dialog */}
      <Dialog
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        title="Add Luggage / Bag"
        maxWidth="sm"
      >
        <form onSubmit={handleAddBag} className="space-y-4">
          <div>
            <Label>Bag Name</Label>
            <Input
              required
              value={bagName}
              onChange={(e) => setBagName(e.target.value)}
              placeholder="e.g. Carry-on Spinner"
            />
          </div>
          <div>
            <Label>Bag Type</Label>
            <Select value={bagType} onChange={(e) => setBagType(e.target.value)}>
              <option value="carry_on">Carry-on Suitcase</option>
              <option value="backpack">Backpack</option>
              <option value="checked">Checked Luggage</option>
              <option value="duffel">Duffel Bag</option>
              <option value="personal">Personal Item</option>
              <option value="custom">Custom</option>
            </Select>
          </div>
          {travellers.length > 0 && (
            <div>
              <Label>Owner (Optional)</Label>
              <Select
                value={bagOwner}
                onChange={(e) => setBagOwner(e.target.value)}
              >
                <option value="">Shared / Any</option>
                {travellers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setBagOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Save Bag
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Add Packing Item Dialog */}
      <Dialog
        open={itemOpen}
        onClose={() => setItemOpen(false)}
        title="Add Packing Item"
        maxWidth="md"
      >
        <form onSubmit={handleAddItem} className="space-y-4">
          {duplicateWarning && (
            <div className="flex items-center gap-2 rounded-xl border border-[#D39A4F]/40 bg-[#FBF4E7] px-3 py-2 text-xs text-text-primary">
              <AlertTriangle className="h-4 w-4 text-[#D39A4F]" />
              An item with this name already exists in this trip. You can still add it if needed for another traveller.
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Item Name</Label>
              <Input
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Passport"
              />
            </div>
            <div>
              <Label>Category</Label>
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {DEFAULT_PACKING_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Quantity</Label>
              <Input
                type="number"
                min="1"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
            </div>
            <div>
              <Label>Assigned Traveller</Label>
              <Select
                value={travellerId}
                onChange={(e) => setTravellerId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {travellers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Assigned Bag</Label>
              <Select value={bagId} onChange={(e) => setBagId(e.target.value)}>
                <option value="">Unassigned</option>
                {bags.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Priority</Label>
              <Select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as PackingItem["priority"])
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="essential">Essential</option>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setItemOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Save Item
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
