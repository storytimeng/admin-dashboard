"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Globe2, Layers3, Settings2 } from "lucide-react";
import { useProtectedSWR } from "@/hooks/use-protected-swr";
import { apiRequest } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

type Google = {
  publisherId: string;
  homeSlot: string;
  readerSlot: string;
  homeEnabled: boolean;
  readerEnabled: boolean;
};
type Settings = Google & {
  environment: { publisher: boolean; home: boolean; reader: boolean };
};
const endpoint = "ads/google";
export function Providers({ custom }: { custom: () => void }) {
  const { data, error, mutate } = useProtectedSWR(endpoint, () =>
    apiRequest<Settings>(endpoint),
  );
  const [changes, setChanges] = useState<Partial<Google>>({});
  const [saving, setSaving] = useState(false);
  if (error)
    return <Button onClick={() => mutate()}>Retry provider settings</Button>;
  if (!data)
    return (
      <p className="p-6 text-sm text-muted-foreground">Loading providers...</p>
    );
  const { environment, ...settings } = data;
  const form = { ...settings, ...changes };
  const change = (patch: Partial<Google>) =>
    setChanges((old) => ({ ...old, ...patch }));
  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_20rem] gap-5 items-start">
      <form
        className="rounded-2xl bg-card border shadow-xs"
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            const saved = await apiRequest<Settings>(endpoint, {
              method: "PUT",
              body: form,
            });
            await mutate(saved, false);
            setChanges({});
            toast.success("Google AdSense settings saved");
          } catch (err) {
            toast.error(
              err instanceof Error
                ? err.message
                : "Could not save Google settings.",
            );
          } finally {
            setSaving(false);
          }
        }}
      >
        <div className="border-b p-5 flex gap-4 items-center">
          <div className="size-11 rounded-xl bg-blue-50 flex items-center justify-center text-2xl font-bold text-blue-600">
            G
          </div>
          <div>
            <h2 className="font-semibold">Google AdSense</h2>
            <p className="text-sm text-muted-foreground">
              Responsive display units for the web
            </p>
          </div>
        </div>
        <fieldset disabled={saving} className="p-5 space-y-6">
          <label className="grid gap-2 text-sm font-medium">
            Publisher ID
            <Input
              value={form.publisherId}
              pattern="ca-pub-[0-9]{16}"
              placeholder={
                environment.publisher
                  ? "Using server default"
                  : "ca-pub-1234567890123456"
              }
              onChange={(e) => change({ publisherId: e.target.value.trim() })}
            />
            <span className="text-muted-foreground text-xs font-normal">
              Blank fields use your deployment settings. Published IDs are
              visible in ad code.
            </span>
          </label>
          <div className="space-y-4">
            {(["home", "reader"] as const).map((page) => {
              const slot = page === "home" ? "homeSlot" : "readerSlot",
                enabled = page === "home" ? "homeEnabled" : "readerEnabled";
              const label = page === "home" ? "Home" : "End of chapter";
              return (
                <div className="rounded-xl border p-4 space-y-3" key={page}>
                  <div className="flex gap-2 justify-between items-center text-sm font-medium">
                    {label}
                    <Switch
                      aria-label={"Enable Google on " + label}
                      checked={form[enabled]}
                      onCheckedChange={(value) => change({ [enabled]: value })}
                    />
                  </div>
                  <Input
                    aria-label={label + " ad unit ID"}
                    inputMode="numeric"
                    pattern="[0-9]{10}"
                    required={form[enabled] && !environment[page]}
                    placeholder={
                      environment[page]
                        ? "Using server default"
                        : "10-digit ad unit ID"
                    }
                    value={form[slot]}
                    onChange={(e) => change({ [slot]: e.target.value.trim() })}
                  />
                </div>
              );
            })}
          </div>
          <p className="flex gap-2 text-sm text-muted-foreground">
            <Globe2 size={17} className="shrink-0" />
            Google fills empty placements when no custom campaign qualifies.
            Keep Auto ads off to avoid overlays. Use AdSense for Google metrics.
          </p>
        </fieldset>
        <div className="p-4 border-t flex justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            disabled={saving || !Object.keys(changes).length}
            onClick={() => setChanges({})}
          >
            Reset
          </Button>
          <Button
            type="submit"
            disabled={saving || !Object.keys(changes).length}
          >
            <Check />
            {saving ? "Saving..." : "Save Google settings"}
          </Button>
        </div>
      </form>
      <div className="space-y-4">
        <article className="p-5 rounded-2xl border bg-card space-y-3">
          <Layers3 className="text-primary" />
          <h2 className="font-semibold">Custom ads</h2>
          <p className="text-muted-foreground text-sm">
            Schedule your own banners and links on web and Android. Each
            campaign has its own limits.
          </p>
          <Button onClick={custom} variant="outline">
            Manage campaigns
          </Button>
        </article>
        <article className="p-5 rounded-2xl border border-dashed space-y-2">
          <Settings2 className="text-muted-foreground" />
          <h2 className="font-semibold">Other networks</h2>
          <p className="text-muted-foreground text-sm">
            Meta Audience Network is not connected. Additional networks need
            their own delivery integration.
          </p>
        </article>
      </div>
    </div>
  );
}
