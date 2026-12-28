"use client";
import { useState } from "react";
import { useAdminRole } from "@/stores/useAdminAuthStore";
import { toast } from "sonner";
import { useProtectedSWR } from "@/hooks/use-protected-swr";
import { apiRequest } from "@/lib/api/client";
import { adminApi } from "@/lib/api/admin";
import { Button } from "@/components/ui/button";

const statuses = ["open", "in_review", "resolved", "dismissed"];
const label = (value: string) => value.replaceAll("_", " ");
type Report = {
  id: string;
  subject: string;
  details: string;
  status: string;
  adminNotes?: string;
  category: string;
  reason?: string;
  targetType?: string;
  targetId?: string;
  partId?: string;
  partType?: "chapter" | "episode";
  createdAt: string;
  reviewedAt?: string;
  reviewedByAdminId?: string;
  reporterEmail?: string;
};

function Review({
  item,
  refresh,
}: {
  item: Report;
  refresh: () => Promise<unknown>;
}) {
  const [notes, setNotes] = useState(item.adminNotes ?? "");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState("");
  const [acted, setActed] = useState(false);
  const id = item.targetId;
  const role = useAdminRole();
  const isStory = item.targetType === "story";
  const action = isStory ? "Suspend story" : "Delete comment";
  async function loadTarget() {
    if (!id) return;
    setBusy(true);
    try {
      const text = isStory
        ? (await adminApi.getStory(id)).title
        : (await adminApi.getComment(item.partType ?? "story", id)).content;
      if (!text) throw Error();
      setPreview(text);
    } catch {
      toast.error(
        "Content could not be loaded. It may already have been removed.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function update(status: string, moderate = false) {
    if (
      moderate &&
      (!id ||
        !preview ||
        !notes.trim() ||
        !window.confirm(action + "? This affects the original content."))
    )
      return;
    setBusy(true);
    let applied = false;
    let nextNotes = notes;
    try {
      if (moderate && id) {
        if (isStory) await adminApi.suspendStory(id);
        else await adminApi.deleteComment(item.partType ?? "story", id);
        applied = true;
        setActed(true);
        nextNotes = notes + "\nAction taken: " + action;
        setNotes(nextNotes);
      }
      await apiRequest("support/admin/reports/" + item.id, {
        method: "PATCH",
        body: { status, adminNotes: nextNotes },
      });
      toast.success("Review saved");
      await refresh();
    } catch {
      toast.error(
        applied
          ? "Content action completed. Save the report status again."
          : "Could not complete this action.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="space-y-3 border rounded-xl p-5 bg-card break-words">
      <div className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
        <span className="capitalize">
          {label(item.reason || item.category)} · {label(item.status)}
        </span>
        <time>{new Date(item.createdAt).toLocaleString()}</time>
      </div>
      <h2 className="text-lg font-semibold">{item.subject}</h2>
      <p className="whitespace-pre-wrap">{item.details}</p>
      <div className="text-xs text-muted-foreground space-y-1">
        <p>
          Report {item.id} · {item.reporterEmail || "No contact email"}
        </p>
        {id && (
          <p>
            {item.targetType} {id} {item.partType} {item.partId}
          </p>
        )}
        {item.reviewedAt && (
          <p>
            Reviewed by {item.reviewedByAdminId} ·{" "}
            {new Date(item.reviewedAt).toLocaleString()}
          </p>
        )}
      </div>
      {id && (isStory || item.targetType === "comment") && (
        <div className="space-y-2">
          <Button disabled={busy} variant="outline" onClick={loadTarget}>
            Inspect {item.targetType}
          </Button>
          {isStory && (
            <a
              className="ml-3 underline text-sm"
              href={
                (process.env.NEXT_PUBLIC_READER_URL || "https://storytime.ng") +
                "/story/" +
                encodeURIComponent(id) +
                (item.partType && item.partId
                  ? "/read?" +
                    item.partType +
                    "Id=" +
                    encodeURIComponent(item.partId)
                  : "")
              }
              target="_blank"
              rel="noreferrer"
            >
              Open story
            </a>
          )}
          {preview && (
            <blockquote className="border-l-2 pl-3 whitespace-pre-wrap">
              {preview}
            </blockquote>
          )}
        </div>
      )}
      <label className="block text-sm">
        Internal review notes
        <textarea
          className="mt-1 w-full p-3 bg-background border rounded-lg"
          value={notes}
          maxLength={4900}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
      <div className="flex gap-2 flex-wrap">
        {statuses.map((s) => (
          <Button
            disabled={busy}
            key={s}
            variant={s === item.status ? "default" : "outline"}
            onClick={() => update(s)}
          >
            {s === item.status
              ? "Save notes"
              : {
                  open: "Reopen",
                  in_review: "Start review",
                  resolved: "Resolve",
                  dismissed: "Dismiss",
                }[s]}
          </Button>
        ))}
        {preview &&
          !acted &&
          (!isStory || role !== "support") &&
          item.status === "in_review" && (
            <Button
              variant="destructive"
              disabled={busy || !notes.trim()}
              onClick={() => update("resolved", true)}
            >
              {action} and resolve
            </Button>
          )}
      </div>
    </article>
  );
}

export default function ReportsPage() {
  const [status, setStatus] = useState("open");
  const [page, setPage] = useState(1);
  const path = "support/admin/reports?status=" + status + "&page=" + page;
  const { data, error, mutate } = useProtectedSWR(path, () =>
    apiRequest<{ reports: Report[] }>(path),
  );
  return (
    <main className="space-y-5 max-w-4xl">
      <h1 className="text-2xl font-semibold">Reports</h1>
      <p className="text-muted-foreground text-sm">
        Start a review and inspect the original content before taking action.
        Record your decision in internal notes.
      </p>
      <div className="flex gap-2 flex-wrap">
        {statuses.map((s) => (
          <Button
            key={s}
            variant={status === s ? "default" : "outline"}
            className="capitalize"
            onClick={() => {
              setPage(1);
              setStatus(s);
            }}
          >
            {label(s)}
          </Button>
        ))}
      </div>
      {error ? (
        <Button onClick={() => mutate()}>Retry loading reports</Button>
      ) : !data ? (
        <p>Loading reports...</p>
      ) : data.reports.length ? (
        data.reports.map((item) => (
          <Review
            key={item.id + item.reviewedAt}
            item={item}
            refresh={() => mutate()}
          />
        ))
      ) : (
        <p>No reports on this page.</p>
      )}
      <div className="flex items-center gap-3">
        <Button
          disabled={page === 1}
          variant="outline"
          onClick={() => setPage(page - 1)}
        >
          Previous
        </Button>
        {page}
        <Button
          variant="outline"
          disabled={data?.reports.length !== 30}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </main>
  );
}
