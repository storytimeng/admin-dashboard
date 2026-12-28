export type Metrics = {
  story?: string;
  title?: string;
  part?: string;
  unit?: string;
  day?: string;
  impressions: number;
  opens: number;
  guests: number;
  reach: number;
  previews: number;
  ends: number;
  prompts: number;
  logins: number;
  paywalls: number;
  upgrades: number;
  reads: number;
  readers: number;
  finishes: number;
  partfinishes: number;
  seconds: number;
};
export type Report = {
  total: Metrics;
  days: Metrics[];
  items: Metrics[];
  social?: {
    likes: number;
    comments: number;
    rating: string | null;
    followers?: number;
  };
};
function percent(n: number, d: number) {
  return d ? Math.round((n / d) * 100) + "%" : "--";
}
export function InsightsReport({
  report,
  select,
}: {
  report: Report;
  select?: (id: string) => void;
}) {
  const { total: t, social, items, days } = report;
  const stats = [
    ["Impressions", t.impressions],
    ["Detail opens", t.opens],
    ["Unique reach", t.reach],
    ["Guest reach", t.guests],
    ["Member reach", t.reach - t.guests],
    ["Sample starts", t.previews],
    ["Sample ends", t.ends],
    ["Sign-in prompts", t.prompts],
    ["Signed in", t.logins],
    ["Premium prompts", t.paywalls],
    ["Upgrades", t.upgrades],
    ["Qualified reads", t.reads],
    ["Unique readers", t.readers],
    ["Story finishes", t.finishes],
    ["Mean read time", t.seconds + "s"],
  ];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {stats.map(([name, n]) => (
          <div
            key={name}
            className="border border-current/10 rounded-xl px-3 py-3"
          >
            <p className="text-xs opacity-75">{name}</p>
            <strong className="text-xl tabular-nums">
              {n.toLocaleString()}
            </strong>
          </div>
        ))}
      </div>
      <div className="grid gap-2 text-sm sm:grid-cols-2">
        {[
          ["Opens / impressions", t.opens, t.impressions],
          ["Sign-ins / prompts", t.logins, t.prompts],
          ["Upgrades / Premium prompts", t.upgrades, t.paywalls],
          ["Finishes / reads", t.finishes, t.reads],
        ].map(([name, n, d]) => (
          <div
            className="flex justify-between rounded-lg bg-current/5 p-3"
            key={name}
          >
            {name}
            <b>{percent(+n, +d)}</b>
          </div>
        ))}
      </div>
      <p className="text-xs opacity-70">
        Rates compare totals in this period. Direct visits can make opens exceed
        impressions. One read is a qualifying reading session in a story or
        part. A finish means reaching the end of the final part.
      </p>
      {social && (
        <p className="text-sm">
          All time &middot; {social.likes} likes &middot; {social.comments}{" "}
          comments &middot; {social.rating ?? "No"} rating{" "}
          {social.followers != null && (
            <> &middot; {social.followers} author followers</>
          )}
        </p>
      )}
      {items.length > 0 && (
        <section>
          <h3 className="font-semibold mb-2">
            {select ? "Stories" : "Chapter and episode performance"}
          </h3>
          <div className="overflow-x-auto max-h-80">
            <table className="w-full text-sm text-right">
              <thead>
                <tr>
                  {[
                    select ? "Story" : "Part",
                    "Samples",
                    "Reads",
                    "Finished",
                    "Drop-off",
                  ].map((x) => (
                    <th className="p-2 first:text-left" key={x}>
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((row) => {
                  const finishes = select ? row.finishes : row.partfinishes;
                  return (
                    <tr
                      key={row.story || row.part}
                      className="border-t border-current/10"
                    >
                      <td className="text-left py-3">
                        {select ? (
                          <button
                            className="underline"
                            type="button"
                            onClick={() => select(row.story!)}
                          >
                            {row.title}
                          </button>
                        ) : (
                          row.unit || "Removed part"
                        )}
                      </td>
                      <td>{row.previews}</td>
                      <td>{row.reads}</td>
                      <td>{finishes}</td>
                      <td>{percent(row.reads - finishes, row.reads)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section>
        <h3 className="font-semibold mb-3">Daily reads</h3>
        <div className="max-h-56 overflow-y-auto space-y-2">
          {days.length ? (
            days.map((row) => (
              <div key={row.day} className="flex items-center gap-3 text-xs">
                <time>{row.day?.slice(0, 10)}</time>
                <span className="flex-1 h-2 rounded-full bg-current/10">
                  <span
                    className="block h-full bg-orange-500 rounded-full"
                    style={{
                      width:
                        (100 * row.reads) /
                          Math.max(1, ...days.map((d) => d.reads)) +
                        "%",
                    }}
                  />
                </span>
                {row.reads}
              </div>
            ))
          ) : (
            <p className="opacity-70 text-sm">
              No activity recorded in this period yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
