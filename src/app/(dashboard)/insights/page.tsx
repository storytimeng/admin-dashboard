"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useProtectedSWR } from "@/hooks/use-protected-swr";
import { apiRequest } from "@/lib/api/client";
import { InsightsReport, type Report } from "@/components/InsightsReport";
const groups = [
  [
    "Guest access",
    ["guestLimit", "Distinct stories per browser (0 is unlimited)"],
    ["windowHours", "Rolling window in hours"],
    ["guestSingle", "Standalone or single part (%)"],
    ["guestWords", "Single sample word cap"],
    ["guestMulti", "First of multiple parts (%)"],
    ["guestMultiWords", "First part word cap"],
  ],
  [
    "Premium samples for free members",
    ["memberSingle", "Standalone or single part (%)"],
    ["memberWords", "Single sample word cap"],
    ["freeParts", "Free opening parts"],
    ["partWords", "Words per opening part"],
  ],
  [
    "Measuring engagement",
    ["visiblePercent", "Visible card area (%)"],
    ["dwellMs", "Continuous visibility (ms)"],
    ["wpm", "Reading speed (words per minute)"],
    ["progress", "Required progress (%)"],
    ["minSeconds", "Minimum active seconds"],
    ["maxSeconds", "Maximum required seconds"],
  ],
] as const;
type Settings = Record<string, number | boolean> & { guestEnabled: boolean };
type Config = { settings: Settings; defaults: Settings };
function Editor({
  initial,
  refresh,
}: {
  initial: Config;
  refresh: () => void;
}) {
  const [p, change] = useState(initial.settings),
    [saving, setSaving] = useState(false);
  const number = (key: string) => Number(p[key]);
  async function save() {
    setSaving(true);
    try {
      await apiRequest("insights/policy", { method: "PUT", body: p });
      refresh();
      toast.success("Reader settings saved");
    } catch {
      toast.error(
        "Check the percentages, caps and time limits. Guest samples cannot exceed member samples.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="space-y-5 max-w-5xl"
    >
      <label className="flex gap-3 items-center border rounded-xl p-5">
        <input
          type="checkbox"
          checked={p.guestEnabled}
          onChange={(e) => change({ ...p, guestEnabled: e.target.checked })}
        />
        <span>
          <b>Allow guest samples</b>
          <br />
          <span className="text-sm text-muted-foreground">
            When off, readers must sign in before reading. Story details remain
            public.
          </span>
        </span>
      </label>
      {groups.map(([title, ...fields]) => (
        <fieldset
          key={title}
          className="rounded-xl border p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <legend className="font-semibold px-2">{title}</legend>
          {fields.map(([key, label]) => (
            <label key={key} className="text-sm space-y-2">
              <span>{label}</span>
              <Input
                type="number"
                min={key === "guestLimit" ? 0 : 1}
                required
                value={Number.isNaN(number(key)) ? "" : number(key)}
                onChange={(e) =>
                  change({ ...p, [key]: e.target.valueAsNumber })
                }
              />
            </label>
          ))}
        </fieldset>
      ))}
      <div className="bg-muted p-4 text-sm rounded-xl">
        <b>Example for a 200-word standalone story</b>
        <p>
          Guests see{" "}
          {p.guestEnabled
            ? Math.min(
                number("guestWords"),
                number("guestSingle") * 2,
                number("memberWords"),
              )
            : 0}{" "}
          words. Free members see up to{" "}
          {Math.min(number("memberWords"), number("memberSingle") * 2)} words on
          Premium. A full read requires{" "}
          {Math.max(
            number("minSeconds"),
            Math.min(
              number("maxSeconds"),
              Math.ceil((120 * number("progress")) / number("wpm")),
            ),
          )}{" "}
          active seconds and {number("progress")}% progress.
        </p>
      </div>
      <div className="flex gap-3">
        <Button disabled={saving} type="submit">
          Save settings
        </Button>
        <Button
          variant="outline"
          type="button"
          onClick={() => change(initial.defaults)}
        >
          Restore defaults
        </Button>
      </div>
    </form>
  );
}
export default function ReaderInsights() {
  const [settings, setSettings] = useState(false),
    [id, select] = useState(""),
    [days, period] = useState("30"),
    [placement, setPlacement] = useState(""),
    [tier, setTier] = useState(""),
    [genre, setGenre] = useState("");
  const query =
    "insights/report?" +
    new URLSearchParams({ days, story: id, placement, tier, genre });
  const report = useProtectedSWR<Report>(
    query,
    () => apiRequest<Report>(query),
    { keepPreviousData: false },
  );
  const policy = useProtectedSWR<Config>("insights/policy", () =>
    apiRequest<Config>("insights/policy"),
  );
  const filter = (
    label: string,
    value: string,
    set: (s: string) => void,
    options: string[],
  ) => (
    <select
      className="p-2 text-sm bg-background rounded-lg border"
      aria-label={label}
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      {options.map((x) => (
        <option key={x} value={x}>
          {x ? (label === "Period" ? x + " days" : x) : label}
        </option>
      ))}
    </select>
  );
  return (
    <main className="space-y-6 p-4 md:p-7">
      <div className="flex items-center flex-wrap gap-4 justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reader insights</h1>
          <p className="text-muted-foreground text-sm">
            Discovery, previews and reading activity
          </p>
        </div>
        <Button variant="outline" onClick={() => setSettings(!settings)}>
          {settings ? "View analytics" : "Preview and reading settings"}
        </Button>
      </div>
      {settings ? (
        policy.error ? (
          <p>Settings unavailable</p>
        ) : policy.data ? (
          <Editor initial={policy.data} refresh={() => void policy.mutate()} />
        ) : (
          <p>Loading settings...</p>
        )
      ) : (
        <>
          <div className="flex gap-3 flex-wrap">
            {filter("Period", days, period, ["7", "30", "90"])}
            {filter("All placements", placement, setPlacement, [
              "",
              "home",
              "library",
              "search",
              "category",
              "community",
              "story",
              "other",
            ])}
            {filter("All stories", tier, setTier, ["", "free", "premium"])}
            <Input
              className="max-w-48"
              placeholder="Filter by genre"
              aria-label="Genre"
              defaultValue={genre}
              onBlur={(e) => setGenre(e.target.value.trim())}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            />
          </div>
          {id && (
            <Button variant="outline" onClick={() => select("")}>
              All stories
            </Button>
          )}
          {report.error ? (
            <p role="alert">
              Unable to load analytics. Check administrator access.
            </p>
          ) : report.isLoading ? (
            <p>Loading analytics...</p>
          ) : (
            report.data && (
              <>
                {id && (
                  <h2 className="font-semibold">{report.data.total.title}</h2>
                )}
                <InsightsReport
                  report={report.data}
                  select={id ? undefined : select}
                />
              </>
            )
          )}
        </>
      )}
    </main>
  );
}
