import { useMemo, useState } from "react";
import { Check, FolderOpen, Link2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AdminButton } from "@/components/admin/AdminHeader";
import { inputClass } from "@/components/admin/fields";
import { Image } from "@/components/ui/image";
import { driveFolderId, parseImageLinks } from "@/lib/drive";
import { listDriveFolderImages } from "@/lib/server-fns";

export default function DriveImportDialog({ open, onOpenChange, yearId, startOrder = 0, onImported }) {
  const [folderLink, setFolderLink] = useState("");
  const [loadingFolder, setLoadingFolder] = useState(false);
  const [folder, setFolder] = useState(null);
  const [selected, setSelected] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const links = useMemo(() => parseImageLinks(text), [text]);

  const reset = () => {
    setFolderLink("");
    setFolder(null);
    setSelected([]);
    setText("");
  };

  const close = () => {
    if (busy) return;
    reset();
    onOpenChange(false);
  };

  const loadFolder = async () => {
    const folderId = driveFolderId(folderLink);
    if (!folderId) {
      toast.error("Paste a Google Drive folder link.");
      return;
    }
    setLoadingFolder(true);
    try {
      const result = await listDriveFolderImages({ data: { folderId } });
      setFolder(result);
      setSelected(result.files.map((file) => file.id));
      if (result.files.length === 0) toast.error("No photos found in this folder.");
    } catch {
      toast.error("Could not read this folder. Make sure Google Drive is connected.");
    } finally {
      setLoadingFolder(false);
    }
  };

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const add = async (images) => {
    if (!yearId || images.length === 0) return;
    setBusy(true);
    try {
      let order = startOrder;
      const records = images.map((image) => ({
        gallery_year_id: yearId,
        image,
        caption_en: "",
        caption_gu: "",
        alt_text: "",
        display_order: order++,
        published: true,
      }));
      await base44.entities.GalleryPhoto.bulkCreate(records);
      toast.success(
        records.length === 1 ? "Photograph added." : `${records.length} photographs added.`
      );
      await onImported?.();
      reset();
      onOpenChange(false);
    } catch {
      toast.error("Could not add these photos.");
    } finally {
      setBusy(false);
    }
  };

  const addFromFolder = () => {
    const images = (folder?.files ?? [])
      .filter((file) => selected.includes(file.id))
      .map((file) => file.image);
    add(images);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto bg-[#F8F4EC]">
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-primary">
            Add photos from Google Drive
          </DialogTitle>
        </DialogHeader>

        <div className="mt-4 space-y-6">
          <div>
            <span className="font-body text-[10px] uppercase tracking-[0.16em] text-foreground/50">
              Drive folder link
            </span>
            <div className="mt-2 flex gap-2">
              <input
                value={folderLink}
                onChange={(event) => setFolderLink(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    loadFolder();
                  }
                }}
                placeholder="https://drive.google.com/drive/folders/…"
                className={inputClass}
              />
              <AdminButton onClick={loadFolder} disabled={loadingFolder || !folderLink.trim()}>
                {loadingFolder ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FolderOpen className="h-3.5 w-3.5" strokeWidth={2} />
                )}
                {loadingFolder ? "Reading…" : "Load photos"}
              </AdminButton>
            </div>

            {folder && folder.files.length > 0 && (
              <>
                {!folder.shared && (
                  <p className="mt-3 font-body text-[11px] leading-relaxed text-destructive">
                    These photos aren’t public yet. In Drive, right-click the folder → Share →
                    “Anyone with the link”, then load the folder again.
                  </p>
                )}
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {folder.files.map((file) => {
                    const active = selected.includes(file.id);
                    return (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => toggle(file.id)}
                        title={file.name}
                        className={`relative aspect-square overflow-hidden border ${
                          active ? "border-primary" : "border-gold/40 opacity-60"
                        }`}
                      >
                        <Image src={file.image} alt={file.name} className="h-full w-full" />
                        {active && (
                          <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center bg-primary text-primary-foreground">
                            <Check className="h-3 w-3" strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="font-body text-[11px] text-foreground/50">
                    {selected.length} of {folder.files.length} selected
                  </span>
                  <AdminButton onClick={addFromFolder} disabled={busy || selected.length === 0}>
                    {busy ? "Adding…" : `Add ${selected.length} photos`}
                  </AdminButton>
                </div>
              </>
            )}
          </div>

          <div className="border-t border-gold/40 pt-5">
            <span className="font-body text-[10px] uppercase tracking-[0.16em] text-foreground/50">
              Or paste photo links (one per line)
            </span>
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={4}
              placeholder={"https://drive.google.com/file/d/…/view"}
              className={`${inputClass} mt-2`}
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 font-body text-[11px] text-foreground/50">
                <Link2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                {links.urls.length} ready to add
              </span>
              <AdminButton
                variant="outline"
                onClick={() => add(links.urls)}
                disabled={busy || links.urls.length === 0}
              >
                Add links
              </AdminButton>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-gold/40 pt-5">
          <AdminButton variant="outline" onClick={close}>
            Close
          </AdminButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}