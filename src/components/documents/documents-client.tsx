"use client";

import React, { useState, useMemo } from "react";
import { FileText, Upload, Download, Trash2, Search } from "lucide-react";
import { updateStore, createId } from "@/lib/local-store";
import type { TravelDocument, Trip } from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

export function DocumentsClient({
  userId,
  trips,
  initialDocs,
}: {
  userId: string;
  trips: Trip[];
  initialDocs: TravelDocument[];
}) {
  const { toast } = useToast();
  const [docs, setDocs] = useState<TravelDocument[]>(initialDocs);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [tripId, setTripId] = useState(trips[0]?.id || "");
  const [title, setTitle] = useState("");
  const [category, setCategory] =
    useState<TravelDocument["category"]>("flight");
  const [uploading, setUploading] = useState(false);

  const filtered = useMemo(() => {
    return docs.filter((d) => {
      if (catFilter !== "all" && d.category !== catFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          d.title.toLowerCase().includes(q) ||
          d.file_name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [docs, catFilter, search]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "File too large for browser storage",
        description: "Please upload files under 2 MB.",
        type: "error",
      });
      e.target.value = "";
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsDataURL(file);
      });

      const row: TravelDocument = {
        id: createId(),
        user_id: userId,
        trip_id: tripId || null,
        booking_id: null,
        expense_id: null,
        title: title.trim() || file.name,
        category,
        file_name: file.name,
        file_path: dataUrl,
        file_size: file.size,
        mime_type: file.type || null,
        notes: null,
        created_at: new Date().toISOString(),
      };
      updateStore((prev) => ({
        ...prev,
        documents: [row, ...prev.documents],
      }));
      setDocs((prev) => [row, ...prev]);
      setTitle("");
      toast({ title: "Document saved in browser storage" });
    } catch (err) {
      toast({
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Storage quota may be full",
        type: "error",
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function openDoc(doc: TravelDocument) {
    const a = document.createElement("a");
    a.href = doc.file_path;
    a.download = doc.file_name;
    a.click();
  }

  async function deleteDoc(doc: TravelDocument) {
    updateStore((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== doc.id),
    }));
    setDocs((prev) => prev.filter((d) => d.id !== doc.id));
    toast({ title: "Document deleted" });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl text-text-primary">
          Travel Documents
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Privately store flight confirmations, hotel vouchers, insurance policies, and receipts.
        </p>
      </div>

      <Card>
        <CardContent className="p-4 grid gap-3 sm:grid-cols-4 items-end">
          <div>
            <Label>Document Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Travel Insurance Policy"
            />
          </div>
          <div>
            <Label>Trip (Optional)</Label>
            <Select value={tripId} onChange={(e) => setTripId(e.target.value)}>
              <option value="">General</option>
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Category</Label>
            <Select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as TravelDocument["category"])
              }
            >
              <option value="flight">Flight</option>
              <option value="hotel">Hotel</option>
              <option value="train">Train</option>
              <option value="insurance">Insurance</option>
              <option value="itinerary">Itinerary</option>
              <option value="voucher">Voucher</option>
              <option value="receipt">Receipt</option>
              <option value="guide">Guide</option>
              <option value="other">Other</option>
            </Select>
          </div>
          <div>
            <label className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-accent-primary px-4 text-sm font-medium text-white hover:bg-accent-primary-hover cursor-pointer">
              <Upload className="h-4 w-4" />
              <span>{uploading ? "Uploading..." : "Upload Document"}</span>
              <input
                type="file"
                className="hidden"
                disabled={uploading}
                onChange={handleUpload}
              />
            </label>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents..."
            className="pl-9"
          />
        </div>
        <Select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
        >
          <option value="all">All Categories</option>
          <option value="flight">Flight</option>
          <option value="hotel">Hotel</option>
          <option value="insurance">Insurance</option>
          <option value="receipt">Receipt</option>
          <option value="other">Other</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No documents uploaded yet"
          description="Upload confirmations, tickets, and receipts to private Supabase Storage with signed-URL access."
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((doc) => {
            const trip = trips.find((t) => t.id === doc.trip_id);
            return (
              <Card key={doc.id}>
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-text-primary">
                        {doc.title}
                      </span>
                      <Badge variant="outline">{doc.category}</Badge>
                    </div>
                    <p className="text-xs text-text-secondary">
                      {doc.file_name} • {(doc.file_size / 1024).toFixed(1)} KB
                      {trip ? ` • ${trip.name}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openDoc(doc)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Open
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteDoc(doc)}
                      className="text-[#C46B67]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
