"use client";

import React, { useState } from "react";
import { FileText, Upload, Trash2, Download } from "lucide-react";
import { updateStore, createId } from "@/lib/local-store";
import type { TravelDocument, Trip } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";

export function DocumentsNotesTab({
  trip,
  userId,
  documents,
  setDocuments,
  mode,
  onNotesSaved,
}: {
  trip: Trip;
  userId: string;
  documents: TravelDocument[];
  setDocuments: React.Dispatch<React.SetStateAction<TravelDocument[]>>;
  mode: "documents" | "notes";
  onNotesSaved: (notes: string) => void;
}) {
  const { toast } = useToast();
  const [notes, setNotes] = useState(trip.notes || "");
  const [savingNotes, setSavingNotes] = useState(false);

  const [docTitle, setDocTitle] = useState("");
  const [docCat, setDocCat] = useState<TravelDocument["category"]>("other");
  const [uploading, setUploading] = useState(false);

  async function saveNotes() {
    setSavingNotes(true);
    try {
      updateStore((prev) => ({
        ...prev,
        trips: prev.trips.map((t) => (t.id === trip.id ? { ...t, notes } : t)),
      }));
      onNotesSaved(notes);
      toast({ title: "Trip notes saved" });
    } finally {
      setSavingNotes(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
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

      const docRow: TravelDocument = {
        id: createId(),
        user_id: userId,
        trip_id: trip.id,
        booking_id: null,
        expense_id: null,
        title: docTitle.trim() || file.name,
        category: docCat,
        file_name: file.name,
        file_path: dataUrl,
        file_size: file.size,
        mime_type: file.type || null,
        notes: null,
        created_at: new Date().toISOString(),
      };

      updateStore((prev) => ({
        ...prev,
        documents: [docRow, ...prev.documents],
      }));
      setDocuments((prev) => [docRow, ...prev]);
      setDocTitle("");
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

  async function downloadDoc(doc: TravelDocument) {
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
    setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    toast({ title: "Document deleted" });
  }

  if (mode === "notes") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Trip Notes &amp; Memories</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            className="min-h-[220px]"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Write down trip ideas, packing reminders, or post-trip memories..."
          />
          <div className="flex justify-end">
            <Button onClick={saveNotes} isLoading={savingNotes}>
              Save Notes
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1">
            <Label>Document Title</Label>
            <Input
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="e.g. Flight Confirmation PDF"
            />
          </div>
          <div className="sm:w-44">
            <Label>Category</Label>
            <Select
              value={docCat}
              onChange={(e) =>
                setDocCat(e.target.value as TravelDocument["category"])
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
            <label className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent-primary px-4 text-sm font-medium text-white hover:bg-accent-primary-hover cursor-pointer">
              <Upload className="h-4 w-4" />
              <span>{uploading ? "Uploading..." : "Upload File"}</span>
              <input
                type="file"
                className="hidden"
                disabled={uploading}
                onChange={handleFileUpload}
              />
            </label>
          </div>
        </CardContent>
      </Card>

      {documents.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No trip documents yet"
          description="Upload confirmations, receipts, insurance policies, and vouchers to private storage."
        />
      ) : (
        <div className="space-y-2">
          {documents.map((doc) => (
            <Card key={doc.id}>
              <CardContent className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-text-primary">
                      {doc.title}
                    </span>
                    <Badge variant="outline">{doc.category}</Badge>
                  </div>
                  <p className="text-xs text-text-secondary">
                    {doc.file_name} • {(doc.file_size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => downloadDoc(doc)}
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
          ))}
        </div>
      )}
    </div>
  );
}
