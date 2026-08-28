"use client";

import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { DocumentView } from "@/lib/types";

export interface UploadDocumentInput {
  file: File;
  category: string;
  description?: string;
}

export function useUploadDocument() {
  return useMutation({
    mutationFn: (input: UploadDocumentInput) => {
      const formData = new FormData();
      formData.append("file", input.file);
      formData.append("category", input.category);
      if (input.description) formData.append("description", input.description);
      return apiClient.postForm<DocumentView>("documents", formData);
    },
  });
}

export function documentDownloadUrl(id: string): string {
  return apiClient.downloadUrl(`documents/${id}/download`);
}
