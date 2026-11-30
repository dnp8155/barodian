import { useState } from "react";
import { FolderOpen, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminButton } from "@/components/admin/AdminHeader";
import { inputClass } from "@/components/admin/fields";
import { driveFolderId } from "@/lib/drive";
import { importDriveYear, listDriveYearFolders } from "@/lib/server-fns";

export default function DriveYearSyncDialog({ open, onOpenChange, onImported }) {
  const [link, setLink] = useState("");
  const [years, setYears] = useState(null);
  const [shared, setShared] = useState(true);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(null);

  const reset = () => {
    setLink("");
    setYears(null);
    setSelected([]);
    setShared(true);
    setProgress(null);
  };

  const close = () => {
    if (progress) return;
    reset();
    onOpenChange(false);
  };

  const read = async () => {
    const parentFolderId = driveFolderId(link);
    if (!parentFolderId) {
      toast.error("Paste the Ganesh Utsav folder link.");
      return;
    }
    setLoading(true);
    try {
      const result = await listDriveYearFolders({ data: { parentFolderId } });
      setYears(result.years);
      setShared(result.shared);
      setSelected(result.years.map((item) => item.folderId));
      if (result.years.length === 0) toast.error("No year folders found inside this folder.");
    } catch {
      toast.error("Could not read this folder. Make sure Google Drive is connected.");
    } finally {
      setLoading(false);
    }
  };

  const toggle = (folderId) => {
    setSelected((prev) =>
      prev.includes(folderId) ? prev.filter((item) => item !== folderId) : [...prev, folderId]
    );
  };

  const run = async () => {
    const chosen = (years ?? []).filter((item) => selected.includes(item.folderId));
    if (chosen.length === 0) return;
    let added = 0;
    setProgress({ done: 0, total: chosen.length, label: "" });

    for (let index = 0; index < chosen.length; index += 1) {
      const item = chosen[index];
      setProgress({ done: index, total: chosen.length, label: item.year });
      try {
        const result = await importDriveYear({ data: { folderId: item.folderId, year: item.year } });
        added += result.added;
      } catch {
        toast.error(`Could not import ${item.year}.`);
      }
    }

    setProgress(null);
    toast.success(added === 1 ? "1 photograph imported." : `${added} photographs imported.`);
    await onImported?.();
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto bg-[#F8F4EC]">
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-primary">
            Sync years from Google Drive
          </DialogTitle>
        </DialogHeader>

        <div className="mt-4 space-y-5">
          <div>
            <span className="font-body text-[10px] uppercase tracking-[0.16em] text-foreground/50">
              Ganesh Utsav folder link
            </span>
            <div className="mt-2 flex gap-2">
              <input
                value={link}
                onChange={(event) => setLink(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    read();
                  }
                }}
                placeholder="https://drive.google.com/drive/folders/…"
                className={inputClass}
              />
              <AdminButton onClick={read} disabled={loading || !link.trim()}>
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FolderOpen className="h-3.5 w-3.5" strokeWidth={2} />
                )}
                {loading ? "Reading…" : "Read folders"}
              </AdminButton>
            </div>
          </div>

          {years && years.length > 0 && (
            <>
              {!shared && (
                <p className="font-body text-[11px] leading-relaxed text-destructive">
                  These photos aren’t public yet. In Drive, right-click the Ganesh Utsav folder →
                  Share → “Anyone with the link”, then read the folders again.
                </p>
              )}

              <div className="divide-y divide-gold/30 border-y border-gold/30">
                {years.map((item) => {
                  const active = selected.includes(item.folderId);
                  return (
                    <button
                      key={item.folderId}
                      type="button"
                      onClick={() => toggle(item.folderId)}
                      className="flex w-full items-center gap-3 py-2.5 text-left"
                    >
                      <span
                        className={`flex h-4 w-4 items-center justify-center border ${
                          active ? "border-primary bg-primary text-primary-foreground" : "border-gold/60"
                        }`}
                      >
                        {active ? "✓" : ""}
                      </span>
                      <span className="font-display text-[16px] text-primary">{item.year}</span>
                      <span className="flex-1 truncate font-body text-[11px] uppercase tracking-[0.12em] text-foreground/40">
                        {item.name}
                      </span>
                      <span className="font-body text-[11px] text-foreground/50">
                        {item.count} photos
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="font-body text-[11px] text-foreground/50">
                  {progress
                    ? `Importing ${progress.label}… (${progress.done + 1}/${progress.total})`
                    : `${selected.length} of ${years.length} years selected`}
                </span>
                <AdminButton onClick={run} disabled={Boolean(progress) || selected.length === 0}>
                  {progress ? "Importing…" : `Import ${selected.length} years`}
                </AdminButton>
              </div>
            </>
          )}
        </div>

        <div className="mt-6 flex justify-end border-t border-gold/40 pt-5">
          <AdminButton variant="outline" onClick={close} disabled={Boolean(progress)}>
            Close
          </AdminButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}