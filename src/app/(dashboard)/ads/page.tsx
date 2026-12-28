"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useProtectedSWR } from "@/hooks/use-protected-swr";
import { apiRequest } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/api/admin";
import { useAdminRole } from "@/stores/useAdminAuthStore";
import Image from "next/image";
import { Input } from "@/components/ui/input";

const labels = {
  home: "Home",
  notifications: "Notifications",
  reader: "End of chapter",
};
type Placement = keyof typeof labels;
const empty = {
  provider: "hosted",
  slotId: "",
  enabled: false,
  title: "",
  imageUrl: "",
  description: "",
  url: "",
};
type Ads = Record<Placement, typeof empty> & { publisherId?: string };

export default function AdsPage() {
  const { data, error, mutate } = useProtectedSWR("app-config/ads/manage", () =>
    apiRequest<Partial<Ads>>("app-config/ads/manage"),
  );
  const [draft, setDraft] = useState<Ads>();
  const role = useAdminRole();
  const [uploading, setUploading] = useState<Placement>();
  const [saving, setSaving] = useState(false);
  if (error) return <Button onClick={() => mutate()}>Retry loading ads</Button>;
  if (!data) return <p>Loading placements...</p>;
  const ads = draft ?? {
    publisherId: data.publisherId ?? "",
    home: { ...empty, ...data.home },
    notifications: { ...empty, ...data.notifications },
    reader: { ...empty, ...data.reader },
  };
  return (
    <form
      className="space-y-6 max-w-3xl"
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
          const saved = await apiRequest<Ads>("app-config/ads", {
            method: "PUT",
            body: ads,
          });
          await mutate(saved, false);
          setDraft(undefined);
          toast.success("Placements saved");
        } catch {
          toast.error(
            "Unable to save. Check IDs, encryption configuration and card fields.",
          );
        } finally {
          setSaving(false);
        }
      }}
    >
      <h1 className="text-2xl font-semibold">Sponsored placements</h1>
      <p className="text-sm text-muted-foreground">
        Each enabled placement shows one sponsored card to free users. Disable
        it to pause delivery or clear its fields to remove it.
      </p>
      <label className="block">
        Google AdSense publisher ID
        <Input
          placeholder="ca-pub-1234567890123456"
          pattern="ca-pub-[0-9]{16}"
          value={ads.publisherId ?? ""}
          disabled={saving || !!uploading}
          onChange={(e) =>
            setDraft({ ...ads, publisherId: e.target.value.trim() })
          }
        />
      </label>
      <p className="text-sm text-muted-foreground">
        Blank Google IDs use server defaults. Use responsive display units on
        approved web pages. Keep Auto ads off and configure your consent
        provider before enabling. Android and Notifications support hosted cards
        only.
      </p>
      {(Object.keys(labels) as Placement[]).map((key) => {
        const slot = ads[key];
        const change = (patch: Partial<typeof empty>) =>
          setDraft({ ...ads, [key]: { ...slot, ...patch } });
        return (
          <fieldset
            disabled={saving || !!uploading}
            className="rounded-xl border p-5 space-y-3"
            key={key}
          >
            <legend className="px-2 font-medium">{labels[key]}</legend>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={slot.enabled}
                onChange={(e) => change({ enabled: e.target.checked })}
              />
              Enabled
            </label>
            {key !== "notifications" && (
              <label className="block">
                Ad source
                <select
                  className="block w-full border rounded-md p-2 bg-background"
                  value={slot.provider}
                  onChange={(e) => change({ provider: e.target.value })}
                >
                  <option value="hosted">Self-hosted card</option>
                  <option value="google">Google AdSense</option>
                </select>
              </label>
            )}
            {slot.provider === "google" ? (
              <label className="block">
                Google ad unit ID
                <Input
                  pattern="[0-9]{10}"
                  placeholder="10 digits or server default"
                  value={slot.slotId}
                  onChange={(e) => change({ slotId: e.target.value.trim() })}
                />
              </label>
            ) : (
              <>
                {(role === "admin" || role === "super_admin") && (
                  <label className="block">
                    Optional banner image
                    <Input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (e) => {
                        const file = e.currentTarget.files?.[0];
                        e.currentTarget.value = "";
                        if (!file) return;
                        setUploading(key);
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
                            "Upload failed. Use a JPEG, PNG or WebP image under 2 MB.",
                          );
                        } finally {
                          setUploading(undefined);
                        }
                      }}
                    />
                    {uploading === key && "Uploading..."}
                  </label>
                )}
                {slot.imageUrl && (
                  <div className="space-y-2">
                    <Image
                      src={slot.imageUrl}
                      unoptimized
                      alt="Banner preview"
                      width={800}
                      height={300}
                      className="w-full max-h-48 object-contain rounded-lg"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => change({ imageUrl: "" })}
                    >
                      Remove banner
                    </Button>
                  </div>
                )}
                <label className="block">
                  Headline
                  <Input
                    required={slot.enabled}
                    maxLength={80}
                    value={slot.title}
                    onChange={(e) => change({ title: e.target.value })}
                  />
                </label>
                <label className="block">
                  Description
                  <Input
                    maxLength={160}
                    value={slot.description}
                    onChange={(e) => change({ description: e.target.value })}
                  />
                </label>
                <label className="block">
                  Destination
                  <Input
                    type="url"
                    pattern="https://.+"
                    required={slot.enabled}
                    maxLength={1024}
                    placeholder="https://example.com"
                    value={slot.url}
                    onChange={(e) => change({ url: e.target.value })}
                  />
                </label>
              </>
            )}
          </fieldset>
        );
      })}
      <Button disabled={saving || !!uploading || !draft}>
        {saving ? "Saving..." : "Save placements"}
      </Button>
    </form>
  );
}
