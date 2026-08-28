"use client";

import { useRef, useState } from "react";
import { FileText, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { DOCUMENT_CATEGORIES, type DocumentCategory } from "@mcms/shared";
import { useUploadDocument } from "@/hooks/use-documents";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { ApiError } from "@/lib/api-client";
import type { DocumentDraft, WizardState } from "../wizard-types";

export function StepDocuments({
  state,
  onNext,
  onBack,
}: {
  state: WizardState;
  onNext: (patch: Partial<WizardState>) => void;
  onBack: () => void;
}) {
  const [documents, setDocuments] = useState<DocumentDraft[]>(state.documents);
  const [notes, setNotes] = useState(state.notes ?? "");
  const [category, setCategory] = useState<DocumentCategory>("NIC_COPY");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const upload = useUploadDocument();

  async function handleFileSelected(file: File) {
    try {
      const doc = await upload.mutateAsync({ file, category });
      setDocuments((prev) => [
        ...prev,
        { documentId: doc.id, category, originalFilename: doc.originalFilename },
      ]);
      toast.success(`Uploaded ${doc.originalFilename}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function removeDocument(documentId: string) {
    setDocuments((prev) => prev.filter((d) => d.documentId !== documentId));
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-3 p-4">
          <p className="text-sm font-medium">Document attachments</p>
          <p className="text-xs text-muted-foreground">
            Accepted formats: PDF, JPG, PNG. Used for NIC copies, income proof, medical reports, and
            photos.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-48">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as DocumentCategory)}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOCUMENT_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={upload.isPending}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
              {upload.isPending ? "Uploading…" : "Upload file"}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,image/jpeg,image/png"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileSelected(file);
              }}
            />
          </div>

          <div className="space-y-2">
            {documents.map((doc) => (
              <div
                key={doc.documentId}
                className="flex items-center gap-2 rounded-md border border-border p-2 text-sm"
              >
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="flex-1">{doc.originalFilename}</span>
                <span className="text-xs text-muted-foreground">{doc.category.replace(/_/g, " ")}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeDocument(doc.documentId)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
            {documents.length === 0 && (
              <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <Label>General notes (optional)</Label>
          <Textarea className="mt-1" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </CardContent>
      </Card>

      <div className="flex justify-between pt-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="button" onClick={() => onNext({ documents, notes: notes || undefined })}>
          Continue
        </Button>
      </div>
    </div>
  );
}
