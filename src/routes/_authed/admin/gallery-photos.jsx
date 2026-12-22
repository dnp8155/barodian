import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { AdminHeader, AdminButton } from "@/components/admin/AdminHeader";
import { TextField } from "@/components/admin/fields";

export const Route = createFileRoute("/_authed/admin/gallery-photos")({ component: GalleryDriveAdmin });

function GalleryDriveAdmin() {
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
      const link = (settings.gallery_drive_folder ?? "").trim();
      if (settings.id) {
        await base44.entities.SiteSettings.update(settings.id, { gallery_drive_folder: link });
      } else {
        await base44.entities.SiteSettings.create({ gallery_drive_folder: link });
      }
      toast.success("Drive folder saved. Photos appear on the site automatically.");
    } catch {
      toast.error("Could not save the folder link.");
    } finally {
      setSaving(false);
    }
  };

  if (!settings) return <p className="font-body text-sm text-foreground/40">Loading…</p>;

  const link = settings.gallery_drive_folder ?? "";

  return (
    <div>
      <AdminHeader
        title="Gallery Photos"
        description="Photos come straight from this Drive folder, year by year. Add or remove photos in Drive and the site follows on its own."
      />

      <section className="mt-8 max-w-2xl border border-gold/40 bg-white/60 p-5 sm:p-6">
        <TextField
          label="Drive folder link"
          value={link}
          onChange={(value) => setSettings({ ...settings, gallery_drive_folder: value })}
          placeholder="https://drive.google.com/drive/folders/..."
        />
        <p className="mt-3 font-body text-[12px] leading-relaxed text-foreground/45">
          Name each subfolder with its year (2019, 2020, 2021…). Everything inside appears in that year's gallery, with no
          manual sync needed.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-gold/40 pt-5">
          {link && (
            <a href={link} target="_blank" rel="noreferrer" className="btn-outline">
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
              Open folder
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