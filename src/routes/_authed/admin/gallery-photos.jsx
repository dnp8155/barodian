import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { AdminHeader, AdminButton } from "@/components/admin/AdminHeader";
import { TextField } from "@/components/admin/fields";
import DownloadSheetCsv from "@/components/admin/DownloadSheetCsv";

export const Route = createFileRoute("/_authed/admin/gallery-photos")({ component: GallerySheetAdmin });

const COLUMNS = "year, image, caption_en, caption_gu, alt_text, order, published";

function GallerySheetAdmin() {
  const [settings, setSettings] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const result = await base44.entities.SiteSettings.list();
      const rows = Array.isArray(result) ? result : (result.items ?? []);
      if (active) setSettings(rows[0] ?? {});
    })();
    return () => {
      active = false;
    };
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const link = (settings.gallery_sheet_url ?? "").trim();
      if (settings.id) {
        await base44.entities.SiteSettings.update(settings.id, { gallery_sheet_url: link });
      } else {
        await base44.entities.SiteSettings.create({ gallery_sheet_url: link });
      }
      toast.success("Gallery Sheet link saved.");
    } catch {
      toast.error("Could not save the Sheet link.");
    } finally {
      setSaving(false);
    }
  };

  if (!settings) return <p className="font-body text-sm text-foreground/40">Loading…</p>;

  const link = settings.gallery_sheet_url ?? "";

  return (
    <div>
      <AdminHeader
        title="Gallery Photos"
        description="The gallery shows photographs straight from this Google Sheet."
        action={<DownloadSheetCsv />}
      />

      <section className="mt-8 max-w-2xl border border-gold/40 bg-white/60 p-5 sm:p-6">
        <TextField
          label="Google Sheet link"
          value={link}
          onChange={(value) => setSettings({ ...settings, gallery_sheet_url: value })}
          placeholder="https://docs.google.com/spreadsheets/d/..."
        />
        <p className="mt-3 font-body text-[12px] leading-relaxed text-foreground/45">
          Columns: {COLUMNS}. Add a row to publish a photograph, change its order to move it, or set published to
          false to hide it.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-gold/40 pt-5">
          {link && (
            <a href={link} target="_blank" rel="noreferrer" className="btn-outline">
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
              Open Sheet
            </a>
          )}
          <AdminButton onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save link"}
          </AdminButton>
        </div>
      </section>
    </div>
  );
}