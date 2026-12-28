"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import {
  Archive,
  BarChart3,
  Copy,
  Eye,
  Layers3,
  MousePointerClick,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  SlidersHorizontal,
  ImagePlus,
  Percent,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useProtectedSWR } from "@/hooks/use-protected-swr";
import { apiRequest } from "@/lib/api/client";
import { CampaignEditor } from "@/components/ads/campaign-editor";
import { Providers } from "@/components/ads/providers";
import {
  type Campaign,
  type Draft,
  draft,
  places,
  placements,
  count,
  date,
  state,
  totals,
} from "@/components/ads/model";

const endpoint = "ads/campaigns";
const tabs = [
  ["Campaigns", Layers3],
  ["Performance", BarChart3],
  ["Providers", SlidersHorizontal],
] as const;
const colors = {
  Live: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Scheduled: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  Paused: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Ended: "bg-muted text-muted-foreground",
  Archived: "bg-muted text-muted-foreground",
};
function Metrics({ data, now }: { data: Campaign[]; now: number }) {
  const summary = totals(data);
  const items = [
    [
      "Live campaigns",
      data.filter((c) => state(c, now) === "Live").length,
      Layers3,
      "bg-orange-500/10 text-orange-600",
    ],
    ["Impressions", count(summary.views), Eye, "bg-sky-500/10 text-sky-600"],
    [
      "Clicks",
      count(summary.clicks),
      MousePointerClick,
      "bg-violet-500/10 text-violet-600",
    ],
    ["Click rate", summary.ctr, Percent, "bg-emerald-500/10 text-emerald-600"],
  ] as const;
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
      {items.map(([label, value, Icon, tint]) => (
        <div
          key={label}
          className="rounded-xl border bg-card shadow-xs p-4 flex justify-between items-start gap-1"
        >
          <div>
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <p className="text-2xl tracking-tight font-semibold tabular-nums mt-2">
              {value}
            </p>
          </div>
          <div className={"rounded-lg p-2 hidden sm:block " + tint}>
            <Icon size={18} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Performance({ data }: { data: Campaign[] }) {
  const [selected, setSelected] = useState("");
  const subset = selected ? data.filter((c) => c.id === selected) : data;
  const total = totals(subset);
  return (
    <section className="border rounded-2xl bg-card shadow-xs">
      <header className="flex items-center flex-wrap gap-3 justify-between p-5 border-b">
        <div>
          <h2 className="font-semibold">Delivery by placement</h2>
          <p className="text-xs text-muted-foreground mt-1">
            Lifetime totals for custom campaigns
          </p>
        </div>
        <select
          aria-label="Filter performance by campaign"
          className="bg-background max-w-full px-3 h-9 rounded-lg border text-sm"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">All campaigns</option>
          {data.map((c) => (
            <option key={c.id} value={c.id}>
              {c.creative.name}
            </option>
          ))}
        </select>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm tabular-nums text-right">
          <thead className="text-xs text-muted-foreground bg-muted/40">
            <tr>
              {["Placement", "Impressions", "Clicks", "Click rate"].map(
                (label) => (
                  <th key={label} className="p-4 font-medium first:text-left">
                    {label}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {placements.map((p) => {
              const t = totals(subset, p);
              return (
                <tr key={p} className="border-t">
                  <td className="text-left p-4 font-medium w-2/5">
                    {places[p]}
                    <div className="mt-2 h-1.5 bg-muted rounded-full">
                      <div
                        className="rounded-full h-full bg-primary"
                        style={{
                          width:
                            (total.views ? (t.views * 100) / total.views : 0) +
                            "%",
                        }}
                      />
                    </div>
                  </td>
                  <td className="p-4">{count(t.views)}</td>
                  <td className="p-4">{count(t.clicks)}</td>
                  <td className="p-4">{t.ctr}</td>
                </tr>
              );
            })}
            <tr className="border-t font-semibold">
              <td className="p-4 text-left">Total</td>
              <td className="p-4">{count(total.views)}</td>
              <td className="p-4">{count(total.clicks)}</td>
              <td className="p-4">{total.ctr}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="border-t p-5 text-sm text-muted-foreground">
        An impression requires at least 50% visibility for one continuous second
        in an active tab. Clicks count once per display. Google reports its own
        results.
      </p>
    </section>
  );
}

export default function AdsPage() {
  const { data, error, mutate, isValidating } = useProtectedSWR<Campaign[]>(
    endpoint,
    () => apiRequest<Campaign[]>(endpoint),
    { refreshInterval: 60000 },
  );
  const [tab, setTab] = useState<string>("Campaigns");
  const [status, setStatus] = useState("All");
  const [query, setQuery] = useState("");
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState("");
  const [editor, setEditor] = useState<{
    source?: Campaign;
    duplicate?: boolean;
  }>();
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  const campaigns = data ?? [];
  const visible = campaigns.filter(
    (c) =>
      (status === "All" ? !c.archived : state(c, now) === status) &&
      [c.creative.title, c.creative.name]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  async function save(id: string, form?: Draft) {
    setBusy(id);
    try {
      await apiRequest(
        endpoint + "/" + id,
        form ? { method: "PUT", body: form } : { method: "DELETE" },
      );
      await mutate();
      toast.success(form ? "Campaign saved" : "Campaign archived");
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to save campaign.",
      );
      return false;
    } finally {
      setBusy("");
    }
  }
  return (
    <div className="space-y-5 w-full max-w-7xl mx-auto pb-10">
      <header className="flex flex-wrap gap-4 items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Advertising</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage placements and measure reach across Storytime.
          </p>
        </div>
        {tab !== "Providers" && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon-lg"
              aria-label="Refresh metrics"
              onClick={() => mutate()}
            >
              <RefreshCw className={isValidating ? "animate-spin" : ""} />
            </Button>
            <Button size="lg" onClick={() => setEditor({})}>
              <Plus />
              New campaign
            </Button>
          </div>
        )}
      </header>
      <nav
        aria-label="Advertising"
        className="flex gap-5 sm:gap-8 border-b overflow-x-auto"
      >
        {tabs.map(([name, Icon]) => (
          <button
            key={name}
            aria-current={tab === name ? "page" : undefined}
            onClick={() => setTab(name)}
            className={
              "border-b-2 flex items-center gap-2 pb-3 px-0.5 text-sm font-medium " +
              (tab === name
                ? "border-primary"
                : "text-muted-foreground border-transparent hover:text-foreground")
            }
          >
            <Icon size={16} className="hidden sm:block" />
            {name}
          </button>
        ))}
      </nav>
      {tab === "Providers" ? (
        <Providers custom={() => setTab("Campaigns")} />
      ) : error ? (
        <Button onClick={() => mutate()}>Retry loading campaigns</Button>
      ) : !data ? (
        <div className="rounded-xl animate-pulse h-48 bg-muted" />
      ) : (
        <>
          <Metrics data={campaigns} now={now} />
          {tab === "Performance" ? (
            <Performance data={campaigns} />
          ) : (
            <section className="rounded-2xl border bg-card shadow-xs">
              <div className="flex flex-wrap gap-3 items-center p-4 border-b">
                <h2 className="mr-auto font-semibold">
                  Custom campaigns{" "}
                  <span className="text-muted-foreground font-normal text-sm">
                    ({visible.length})
                  </span>
                </h2>
                <div className="relative">
                  <Search
                    className="absolute left-3 top-2.5 text-muted-foreground"
                    size={15}
                  />
                  <Input
                    className="pl-9 w-full sm:w-52"
                    placeholder="Search campaigns"
                    aria-label="Search campaigns"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <select
                  aria-label="Filter by status"
                  className="h-9 text-sm border rounded-lg px-3 bg-background"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  {["All", ...Object.keys(colors)].map((s) => (
                    <option key={s} value={s}>
                      {s === "All" ? "All statuses" : s}
                    </option>
                  ))}
                </select>
              </div>
              {!visible.length ? (
                <div className="text-center py-14 px-6">
                  <div className="relative mx-auto mb-6 grid place-items-center size-16 rounded-2xl bg-primary/10 text-primary">
                    <ImagePlus size={30} />
                  </div>
                  <h3 className="font-semibold text-lg">
                    {campaigns.length
                      ? "No matching campaigns"
                      : "Create your first campaign"}
                  </h3>
                  <p className="text-muted-foreground text-sm mt-2 max-w-sm mx-auto mb-5">
                    {campaigns.length
                      ? "Change the search or status filter."
                      : "Add a sponsored card, choose where it appears and set a finish date and daily limit."}
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => {
                      if (campaigns.length) {
                        setQuery("");
                        setStatus(
                          campaigns.every((c) => c.archived)
                            ? "Archived"
                            : "All",
                        );
                      } else setEditor({});
                    }}
                  >
                    {campaigns.length ? "Show campaigns" : "Create campaign"}
                  </Button>
                </div>
              ) : (
                visible.map((c) => {
                  const s = state(c, now),
                    t = totals([c]),
                    a = c.creative;
                  return (
                    <article
                      key={c.id}
                      className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] items-center p-5 gap-4 border-b last:border-b-0"
                    >
                      <div className="flex gap-4 min-w-0">
                        <div className="size-16 sm:w-24 sm:h-20 shrink-0 bg-primary/10 text-primary rounded-xl overflow-hidden grid place-items-center">
                          {a.imageUrl ? (
                            <Image
                              unoptimized
                              src={a.imageUrl}
                              width={160}
                              height={120}
                              className="size-full object-cover"
                              alt=""
                            />
                          ) : (
                            <Layers3 />
                          )}
                        </div>
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex gap-2 items-center flex-wrap">
                            <h3 className="truncate font-semibold text-sm">
                              {a.name}
                            </h3>
                            <span
                              className={
                                "text-[11px] font-medium px-2 py-0.5 rounded-full " +
                                colors[s]
                              }
                            >
                              {s}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {date(c.startsAt)} – {date(c.endsAt)} ·{" "}
                            {a.seconds ? a.seconds + "s rotation" : "Static"} ·{" "}
                            {a.dailyCap} views/day
                          </p>
                          <div className="flex gap-1 flex-wrap">
                            {c.placements.map((p) => (
                              <span
                                key={p}
                                className="text-[11px] px-2 py-0.5 bg-muted rounded-md"
                              >
                                {places[p]}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="flex md:flex-col items-center md:items-end justify-between gap-2 flex-wrap">
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {count(t.views)} views · {count(t.clicks)} clicks ·{" "}
                          {t.ctr} CTR
                        </span>
                        <div className="flex gap-1">
                          {!c.archived && (
                            <>
                              {s !== "Ended" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={!!busy}
                                  onClick={() =>
                                    save(c.id, {
                                      ...draft(c),
                                      enabled: !c.enabled,
                                    })
                                  }
                                >
                                  {c.enabled ? <Pause /> : <Play />}
                                  {c.enabled ? "Pause" : "Enable"}
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditor({ source: c })}
                              >
                                <Pencil />
                                Edit
                              </Button>
                            </>
                          )}
                          <Button
                            aria-label={"Duplicate " + a.name}
                            title="Duplicate"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() =>
                              setEditor({ source: c, duplicate: true })
                            }
                          >
                            <Copy />
                          </Button>
                          {!c.archived && (
                            <Button
                              aria-label={"Archive " + a.name}
                              variant="ghost"
                              title="Archive"
                              size="icon-sm"
                              disabled={!!busy}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    "Archive this campaign? Delivery will stop. You can duplicate it later.",
                                  )
                                )
                                  void save(c.id);
                              }}
                            >
                              <Archive />
                            </Button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          )}
        </>
      )}
      {editor && (
        <CampaignEditor
          now={now}
          {...editor}
          close={() => setEditor(undefined)}
          save={async (id, form) => {
            if (await save(id, form)) {
              setQuery("");
              setStatus("All");
              setTab("Campaigns");
              setEditor(undefined);
            }
          }}
        />
      )}
    </div>
  );
}
