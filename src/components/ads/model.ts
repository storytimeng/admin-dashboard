export const places = {
  home: "Home",
  reader: "End of chapter",
  story: "Story details",
  library: "Library",
  notifications: "Notifications",
};
export type Place = keyof typeof places;
export const placements = Object.keys(places) as Place[];
export type Creative = {
  variants?: import("./ad-creative").Variants;
  name: string;
  title: string;
  description: string;
  imageUrl: string;
  url: string;
  seconds: number;
  dailyCap: number;
  every: number;
};
export type Campaign = {
  id: string;
  enabled: boolean;
  startsAt: string;
  endsAt: string;
  placements: Place[];
  creative: Creative;
  archived: boolean;
  breakdown: Partial<Record<Place, { views: number; clicks: number }>>;
};
export type Draft = Creative &
  Pick<Campaign, "startsAt" | "endsAt" | "placements" | "enabled">;
export function draft(c?: Campaign): Draft {
  if (c)
    return {
      ...c.creative,
      enabled: c.enabled,
      startsAt: c.startsAt,
      endsAt: c.endsAt,
      placements: c.placements,
    };
  return {
    name: "",
    title: "",
    description: "",
    imageUrl: "",
    url: "",
    seconds: 15,
    dailyCap: 3,
    every: 1,
    enabled: false,
    placements: ["home"],
    startsAt: new Date().toISOString(),
    endsAt: new Date(Date.now() + 7 * 86400000).toISOString(),
  };
}
export function state(c: Campaign, now: number) {
  if (c.archived) return "Archived";
  if (Date.parse(c.endsAt) <= now) return "Ended";
  if (!c.enabled) return "Paused";
  return Date.parse(c.startsAt) > now ? "Scheduled" : "Live";
}
export function totals(campaigns: Campaign[], place?: Place) {
  let views = 0,
    clicks = 0;
  for (const c of campaigns)
    for (const p of place ? [place] : placements) {
      views += c.breakdown[p]?.views ?? 0;
      clicks += c.breakdown[p]?.clicks ?? 0;
    }
  return {
    views,
    clicks,
    ctr: views ? ((100 * clicks) / views).toFixed(1) + "%" : "—",
  };
}
export const date = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export const count = (n: number) => n.toLocaleString();
