"use client";

import { useState } from "react";
import { QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { familyQrCodeUrl } from "@/hooks/use-families";

export function QrCodeDialog({ familyId, registrationCode }: { familyId: string; registrationCode: string }) {
  const [downloading, setDownloading] = useState(false);
  const qrUrl = familyQrCodeUrl(familyId);

  async function handleDownload() {
    setDownloading(true);
    try {
      const res = await fetch(qrUrl, { credentials: "include" });
      if (!res.ok) return;
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `${registrationCode}-qr.png`;
      link.click();
      URL.revokeObjectURL(objectUrl);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <QrCode />
          QR Code
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{registrationCode}</DialogTitle>
          <DialogDescription>Scan to open this family&apos;s profile in the app.</DialogDescription>
        </DialogHeader>
        <div className="flex justify-center py-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrUrl} alt={`QR code for family ${registrationCode}`} width={256} height={256} className="rounded-md border" />
        </div>
        <DialogFooter>
          <Button onClick={handleDownload} disabled={downloading}>
            {downloading ? "Preparing…" : "Download"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
