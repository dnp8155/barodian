import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { AdminButton } from "@/components/admin/AdminHeader";

const escapeCell = (value) => {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Downloads every stored photograph as a CSV ready to import into the gallery Sheet. */
export default function DownloadSheetCsv() {
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const yearsResult = await base44.entities.GalleryYear.list("-year", 400);
      const yearRows = Array.isArray(yearsResult) ? yearsResult : (yearsResult.items ?? []);
      const yearById = {};
      yearRows.forEach((year) => {
        yearById[year.id] = year.year;
      });

      const photos = [];
      let cursor = null;
      for (let i = 0; i < 12; i += 1) {
        const page = await base44.entities.GalleryPhoto.filter(
          {},
          cursor
            ? { sort: "display_order", limit: 1000, cursor }
            : { sort: "display_order", limit: 1000 }
        );
        const items = Array.isArray(page) ? page : (page.items ?? []);
        photos.push(...items);
        const next = Array.isArray(page) ? null : page.next_cursor;
        if (!next || items.length === 0 || next === cursor) break;
        cursor = next;
      }

      const rows = [["year", "image", "caption_en", "caption_gu", "alt_text", "order", "published"]];
      photos.forEach((photo, index) => {
        rows.push([
          yearById[photo.gallery_year_id] ?? "",
          photo.image,
          photo.caption_en,
          photo.caption_gu,
          photo.alt_text,
          photo.display_order ?? index,
          photo.published === false ? "false" : "true",
        ]);
      });

      const csv = rows.map((row) => row.map(escapeCell).join(",")).join("\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "barodian-gallery.csv";
      link.click();
      URL.revokeObjectURL(url);
      toast.success(`${photos.length} photographs exported.`);
    } catch {
      toast.error("Could not export the gallery.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminButton variant="outline" onClick={run} disabled={busy}>
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" strokeWidth={2} />}
      {busy ? "Exporting…" : "Download CSV"}
    </AdminButton>
  );
}