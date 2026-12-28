"use client";
import { useState } from "react";
import { AdCreative, formats, defaults, type Variant } from "./ad-creative";
import type { Place } from "./model";
import { Check, ImagePlus, Trash2 } from "lucide-react";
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
  const [preview, setPreview] = useState<Place>(
    () => form.placements[0] ?? "home",
  );
  const variant = form.variants?.[preview] ?? {};
  const layout = variant.layout ?? defaults[preview];
  function updateVariant(p: Place, patch: Variant) {
    setForm((old) => ({
      ...old,
      variants: { ...old.variants, [p]: { ...old.variants?.[p], ...patch } },
    }));
  }
  async function upload(e: React.ChangeEvent<HTMLInputElement>, place?: Place) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = "";
    if (!file || uploading) return;
    setUploading(true);
    try {
      const { imageUrl } = await adminApi.uploadAdminImage(file, "uploads");
      if (!imageUrl?.startsWith("https://res.cloudinary.com/")) throw Error();
      if (place) updateVariant(place, { imageUrl });
      else change({ imageUrl });
    } catch {
      toast.error("Upload failed. Try a JPEG, PNG or WebP under 2 MB.");
    } finally {
      setUploading(false);
    }
  }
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
      <DialogContent className="sm:max-w-5xl p-0 gap-0 overflow-hidden">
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
          <div className="grid md:grid-cols-[1.1fr_1fr] max-h-[66dvh] overflow-y-auto">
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
                      onChange={(e) => upload(e)}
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
                        onClick={() => {
                          if (!active) setPreview(p);
                          change({
                            placements: active
                              ? form.placements.filter((x) => x !== p)
                              : [...form.placements, p],
                          });
                        }}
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
              <div className="space-y-3">
                <div
                  className="flex flex-wrap gap-1.5"
                  aria-label="Preview placement"
                >
                  {placements.map((p) => (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={preview === p}
                      onClick={() => setPreview(p)}
                      className={
                        "rounded-lg border px-2 py-1.5 text-xs " +
                        (preview === p
                          ? "bg-primary text-primary-foreground"
                          : "bg-card hover:bg-muted")
                      }
                    >
                      {places[p]}
                    </button>
                  ))}
                </div>
                {!form.placements.includes(preview) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      change({ placements: [...form.placements, preview] })
                    }
                    className="text-xs text-primary underline"
                  >
                    Preview only. Add {places[preview]} to campaign
                  </button>
                )}
                <label className="grid gap-1 font-medium text-sm">
                  {places[preview]} layout
                  <select
                    disabled={busy || uploading}
                    className="h-9 rounded-lg border px-2 bg-card"
                    value={variant.layout ?? ""}
                    onChange={(e) =>
                      updateVariant(preview, {
                        layout:
                          (e.target.value as Variant["layout"]) || undefined,
                      })
                    }
                  >
                    <option value="">
                      Default ({formats[defaults[preview]]})
                    </option>
                    {Object.entries(formats)
                      .filter(
                        ([key]) =>
                          preview === "home" ||
                          !["card", "carousel"].includes(key),
                      )
                      .map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                  </select>
                </label>
                <div
                  className={
                    "rounded-2xl border p-3 shadow-xs " +
                    (preview === "reader"
                      ? "bg-zinc-900 text-zinc-100"
                      : "bg-card text-card-foreground")
                  }
                >
                  <div
                    className="mb-3 flex items-center justify-between gap-2 text-xs"
                    aria-live="polite"
                  >
                    <strong>{places[preview]}</strong>
                    <span className="rounded-full bg-current/5 px-2 py-1">
                      {formats[layout]}
                    </span>
                  </div>
                  <div
                    className={
                      layout === "card"
                        ? "flex gap-3 overflow-hidden justify-center"
                        : layout === "carousel"
                          ? "h-52 overflow-hidden rounded-xl"
                          : ""
                    }
                  >
                    {layout === "card" && (
                      <div aria-hidden className="w-40 shrink-0">
                        <div className="h-28 rounded-lg bg-current/10" />
                        <div className="mt-2 h-3 bg-current/10 rounded" />
                      </div>
                    )}
                    <div
                      className={layout === "card" ? "w-40 shrink-0" : "h-full"}
                    >
                      <AdCreative
                        placement={preview}
                        ad={{ ...form, title: form.title || "Your headline" }}
                      />
                    </div>
                    {layout === "card" && (
                      <div aria-hidden className="w-40 shrink-0">
                        <div className="h-28 rounded-lg bg-current/10" />
                        <div className="mt-2 h-3 bg-current/10 rounded" />
                      </div>
                    )}
                  </div>
                  {preview === "home" && (
                    <p className="mt-3 text-xs text-muted-foreground">
                      {layout === "card"
                        ? "Appears between stories in a Home row."
                        : layout === "carousel"
                          ? "Appears inside Only on Storytime when the carousel is visible."
                          : "Appears as a small strip between story rows."}
                    </p>
                  )}
                  {preview === "reader" && (
                    <div className="text-center mt-3 rounded-lg border border-white/20 py-2 text-xs">
                      Next chapter
                    </div>
                  )}
                </div>
                <fieldset className="space-y-2" disabled={busy || uploading}>
                  {layout !== "text" && (
                    <>
                      <p className="text-xs text-muted-foreground">
                        {variant.imageUrl
                          ? "Custom artwork"
                          : form.imageUrl
                            ? "Using campaign banner"
                            : "Built-in artwork"}{" "}
                        &middot;{" "}
                        {layout === "card" || layout === "carousel"
                          ? "Landscape"
                          : layout === "banner"
                            ? "Wide strip"
                            : layout === "cover"
                              ? "2:3 portrait"
                              : "1:1 square"}
                      </p>
                      {(role === "super_admin" || role === "admin") && (
                        <label className="flex items-center gap-2 cursor-pointer border rounded-lg p-2 bg-card text-xs">
                          <ImagePlus size={15} />
                          {uploading
                            ? "Uploading..."
                            : "Upload for " + places[preview]}
                          <input
                            type="file"
                            className="sr-only"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => upload(e, preview)}
                          />
                        </label>
                      )}
                    </>
                  )}
                  {(variant.layout || variant.imageUrl) && (
                    <button
                      type="button"
                      className="text-xs underline"
                      onClick={() =>
                        updateVariant(preview, {
                          imageUrl: undefined,
                          layout: undefined,
                        })
                      }
                    >
                      Reset {places[preview]} to defaults
                    </button>
                  )}
                </fieldset>
              </div>
              <fieldset className="space-y-3" disabled={busy}>
                <legend className="font-semibold">Rotation & frequency</legend>
                <label className="flex items-center justify-between gap-2 text-sm">
                  Rotate when another ad fits
                  <Switch
                    checked={form.seconds !== undefined}
                    onCheckedChange={(checked) =>
                      change({ seconds: checked ? 15 : undefined })
                    }
                  />
                </label>
                <p className="text-xs text-muted-foreground">
                  A single ad stays in place until the campaign ends or is
                  paused.
                </p>
                {(
                  [
                    ["seconds", "Visible seconds before rotation", 5, 300],
                    ["every", "Show every N visits", 1, 100],
                    ["dailyCap", "Daily view limit", 1, 100],
                  ] as const
                )
                  .filter(
                    ([key]) => key !== "seconds" || form.seconds !== undefined,
                  )
                  .map(([key, label, min, max]) => (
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
