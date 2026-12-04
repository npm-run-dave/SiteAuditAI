"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function DownloadPdfButton({ targetId, fileName }) {
  const [loading, setLoading] = useState(false);

  async function handleDownload() {
    setLoading(true);
    try {
      // html2canvas-pro (not html2canvas) — Tailwind v4 compiles every `/NN`
      // opacity modifier (bg-white/10, border-danger/20, etc.) to
      // `color-mix(in oklab, ...)`, which the original html2canvas can't
      // parse at all. This fork adds oklch/oklab/lab/color-mix support.
      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import("jspdf"),
        import("html2canvas-pro"),
      ]);

      const node = document.getElementById(targetId);
      if (!node) throw new Error("Report content not found");

      const canvas = await html2canvas(node, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF({ orientation: "p", unit: "pt", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(fileName);
    } catch (err) {
      toast.error(err.message || "Could not generate PDF");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant="secondary" onClick={handleDownload} loading={loading}>
      <FileDown className="size-4" /> Download PDF
    </Button>
  );
}
