"use client";
import { useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Check, ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api/admin";
import { useAdminRole } from "@/stores/useAdminAuthStore";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { type Campaign, type Draft, draft, places, placements } from "./model";

function localTime(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export function CampaignEditor({
  now,
  source,
  duplicate,
  close,
  save,
}: {
  now: number;
  source?: Campaign;
  duplicate?: boolean;
  close: () => void;
  save: (id: string, d: Draft) => Promise<void>;
}) {
  const [form, setForm] = useState(() => {
    const d = draft(source);
    if (!duplicate) return d;
    const fresh = draft();
    return {
      ...d,
      name: (d.name + " copy").slice(0, 80),
      enabled: false,
      startsAt: fresh.startsAt,
      endsAt: fresh.endsAt,
    };
  });
  const [id] = useState(() =>
    source && !duplicate ? source.id : crypto.randomUUID(),
  );
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const role = useAdminRole();
  const change = (patch: Partial<Draft>) =>
    setForm((old) => ({ ...old, ...patch }));
  const editing = !!source && !duplicate;
  const invalid =
    !form.startsAt ||
    !form.endsAt ||
    Date.parse(form.endsAt) <= Date.parse(form.startsAt) ||
    (form.enabled && Date.parse(form.endsAt) <= now);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy && !uploading) close();
      }}
    >
      <DialogContent className="sm:max-w-4xl p-0 gap-0 overflow-hidden">
        <div className="border-b p-5">
          <DialogTitle>
            {editing ? "Edit campaign" : "New campaign"}
          </DialogTitle>
          <DialogDescription>
            Custom ads · All times use{" "}
            {Intl.DateTimeFormat().resolvedOptions().timeZone}
          </DialogDescription>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (invalid || !form.placements.length || uploading || busy) return;
            setBusy(true);
            try {
              await save(id, form);
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="grid md:grid-cols-[1.3fr_1fr] max-h-[66dvh] overflow-y-auto">
            <fieldset disabled={busy} className="p-5 space-y-4 min-w-0">
              <label className="grid gap-1.5 font-medium">
                Campaign name
                <Input
                  required
                  maxLength={80}
                  placeholder="e.g. Spring reading week"
                  value={form.name}
                  onChange={(e) => change({ name: e.target.value })}
                />
              </label>
              <div className="border-t pt-4 space-y-3">
                <h3 className="font-semibold">What readers see</h3>
                <label className="grid gap-1.5">
                  Headline
                  <Input
                    required
                    maxLength={80}
                    placeholder="A short, inviting headline"
                    value={form.title}
                    onChange={(e) => change({ title: e.target.value })}
                  />
                </label>
                <label className="grid gap-1.5">
                  Description
                  <Input
                    maxLength={160}
                    placeholder="Add a little more detail"
                    value={form.description}
                    onChange={(e) => change({ description: e.target.value })}
                  />
                </label>
                <label className="grid gap-1.5">
                  Destination URL
                  <Input
                    required
                    type="url"
                    pattern="https://.+"
                    maxLength={1024}
                    placeholder="https://example.com"
                    value={form.url}
                    onChange={(e) => change({ url: e.target.value })}
                  />
                </label>
                {(role === "super_admin" || role === "admin") && (
                  <label className="relative flex items-center justify-center gap-2 rounded-xl border border-dashed p-3 text-sm hover:bg-muted cursor-pointer focus-within:ring-2">
                    <ImagePlus size={17} />
                    {uploading
                      ? "Uploading..."
                      : form.imageUrl
                        ? "Replace banner"
                        : "Upload optional banner"}
                    <input
                      className="sr-only"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploading}
                      onChange={async (e) => {
                        const file = e.currentTarget.files?.[0];
                        e.currentTarget.value = "";
                        if (!file) return;
                        setUploading(true);
                        try {
                          const uploaded = await adminApi.uploadAdminImage(
                            file,
                            "uploads",
                          );
                          if (
                            !uploaded.imageUrl?.startsWith(
                              "https://res.cloudinary.com/",
                            )
                          )
                            throw Error();
                          change({ imageUrl: uploaded.imageUrl });
                        } catch {
                          toast.error(
                            "Upload failed. Try a JPEG, PNG or WebP under 2 MB.",
                          );
                        } finally {
                          setUploading(false);
                        }
                      }}
                    />
                  </label>
                )}
                {form.imageUrl && (
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    onClick={() => change({ imageUrl: "" })}
                  >
                    <Trash2 />
                    Remove banner
                  </Button>
                )}
              </div>
              <fieldset className="space-y-2">
                <legend className="font-semibold">Placements</legend>
                <div className="flex gap-2 flex-wrap">
                  {placements.map((p) => {
                    const active = form.placements.includes(p);
                    return (
                      <button
                        type="button"
                        key={p}
                        aria-pressed={active}
                        onClick={() =>
                          change({
                            placements: active
                              ? form.placements.filter((x) => x !== p)
                              : [...form.placements, p],
                          })
                        }
                        className={
                          "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium border " +
                          (active
                            ? "bg-primary/10 border-primary/60"
                            : "hover:bg-muted")
                        }
                      >
                        {active && <Check size={14} />}
                        {places[p]}
                      </button>
                    );
                  })}
                </div>
                {!form.placements.length && (
                  <span className="text-destructive text-xs">
                    Select at least one page.
                  </span>
                )}
              </fieldset>
              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-2 font-semibold">Schedule</legend>
                {(["startsAt", "endsAt"] as const).map((k) => (
                  <label key={k} className="grid gap-1.5 min-w-0">
                    {k === "startsAt" ? "Start" : "End"}
                    <Input
                      className="min-w-0"
                      type="datetime-local"
                      required
                      value={localTime(form[k])}
                      onChange={(e) =>
                        change({
                          [k]: e.target.value
                            ? new Date(e.target.value).toISOString()
                            : "",
                        })
                      }
                    />
                  </label>
                ))}
                {invalid && (
                  <p className="col-span-full text-xs text-destructive">
                    End must follow start. Enabled campaigns must end in the
                    future.
                  </p>
                )}
              </fieldset>
            </fieldset>
            <div className="p-5 bg-muted/40 space-y-5 min-w-0 md:border-l">
              <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Live preview
              </div>
              <div className="rounded-2xl border bg-card p-4 shadow-sm [overflow-wrap:anywhere]">
                <p className="uppercase tracking-widest text-[10px] text-muted-foreground">
                  Sponsored
                </p>
                {form.imageUrl && (
                  <Image
                    unoptimized
                    width={800}
                    height={300}
                    src={form.imageUrl}
                    alt="Campaign preview"
                    className="w-full max-h-40 mt-3 rounded-lg object-contain"
                  />
                )}
                <p className="font-semibold mt-2">
                  {form.title || "Your headline"}{" "}
                  <ArrowUpRight className="inline" size={15} />
                </p>
                <p className="text-sm mt-1 text-muted-foreground">
                  {form.description || "Your description will appear here."}
                </p>
              </div>
              <fieldset className="space-y-3" disabled={busy}>
                <legend className="font-semibold">Rotation & frequency</legend>
                {(
                  [
                    ["seconds", "Seconds on screen", 5, 300],
                    ["every", "Show every N visits", 1, 100],
                    ["dailyCap", "Daily view limit", 1, 100],
                  ] as const
                ).map(([key, label, min, max]) => (
                  <label
                    className="flex items-center justify-between gap-3"
                    key={key}
                  >
                    {label}
                    <Input
                      type="number"
                      className="w-20 text-center bg-card"
                      required
                      min={min}
                      max={max}
                      value={form[key] || ""}
                      onChange={(e) =>
                        change({ [key]: Number(e.target.value) })
                      }
                    />
                  </label>
                ))}
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Eligible on the first visit and every {form.every || 1}{" "}
                  thereafter. Up to {form.dailyCap || 0} views per browser each
                  UTC day across selected pages. Rotation pauses while
                  offscreen.
                </p>
              </fieldset>
            </div>
          </div>
          <div className="border-t flex gap-2 flex-wrap items-center justify-end p-4">
            <label className="mr-auto flex gap-2 items-center text-sm">
              <Switch
                checked={form.enabled}
                disabled={busy}
                onCheckedChange={(enabled) => change({ enabled })}
              />
              {form.enabled ? "Enabled" : "Paused"}
            </label>
            <Button
              type="button"
              variant="outline"
              disabled={busy || uploading}
              onClick={close}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy || uploading || invalid || !form.placements.length}
            >
              {busy
                ? "Saving..."
                : editing
                  ? "Save changes"
                  : "Create campaign"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
