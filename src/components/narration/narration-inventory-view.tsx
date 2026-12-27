"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useProtectedSWR } from "@/hooks/use-protected-swr";
import Link from "next/link";
import { formatDistanceToNow, parseISO } from "date-fns";
import {
  CheckCircle2,
  Clock3,
  CloudUpload,
  ListTodo,
  Loader2,
  Mic,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  XCircle,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { TablePagination } from "@/components/shared/table-pagination";
import {
  SerialNumberCell,
  SerialNumberHead,
} from "@/components/shared/serial-number-head";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { adminApi } from "@/lib/api/admin";
import type { AudioInventory, NarrationInventoryStatus } from "@/types/admin";

const STATUS_OPTIONS: Array<{
  value: NarrationInventoryStatus | "all";
  label: string;
}> = [
  { value: "all", label: "All statuses" },
  { value: "ready", label: "Uploaded (ready)" },
  { value: "queued", label: "Queued" },
  { value: "pending", label: "Generating" },
  { value: "missing", label: "Not started" },
  { value: "failed", label: "Failed" },
];

function statusBadge(status: NarrationInventoryStatus) {
  switch (status) {
    case "ready":
      return (
        <Badge className="bg-emerald-600 hover:bg-emerald-600">Uploaded</Badge>
      );
    case "queued":
      return <Badge variant="secondary">Queued</Badge>;
    case "pending":
      return (
        <Badge className="bg-amber-500 hover:bg-amber-500">Generating</Badge>
      );
    case "failed":
      return <Badge variant="destructive">Failed</Badge>;
    case "missing":
      return <Badge variant="outline">Not started</Badge>;
    default: {
      const _exhaustive: never = status;
      return <Badge variant="outline">{_exhaustive}</Badge>;
    }
  }
}

function formatDuration(seconds: number | null): string {
  if (!seconds || seconds <= 0) return "-";
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.round(seconds % 60);
  return `${minutes}m ${remainder}s`;
}

function KpiCard({
  title,
  value,
  sub,
  icon: Icon,
  loading,
}: {
  title: string;
  value: string | number;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  loading?: boolean;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row justify-between items-center space-y-0 pb-2">
        <CardTitle className="font-medium text-sm">{title}</CardTitle>
        <Icon className="size-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="w-20 h-8" />
        ) : (
          <>
            <div className="font-semibold tabular-nums text-2xl">{value}</div>
            {sub ? (
              <p className="mt-1 text-muted-foreground text-xs">{sub}</p>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function NarrationInventoryView() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [status, setStatus] = useState<NarrationInventoryStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, pageSize]);

  const { data, error, isLoading, mutate } = useProtectedSWR(
    ["admin-audio-inventory", page, pageSize, status, debouncedSearch],
    () =>
      adminApi.getAudioInventory({
        page,
        limit: pageSize,
        status,
        search: debouncedSearch,
      }),
    { refreshInterval: 30_000 },
  );

  const { data: pregenStatusData, mutate: mutatePregenStatus } =
    useProtectedSWR(
      "admin-audio-pregen-status",
      () => adminApi.getAudioPregenStatus(),
      { refreshInterval: 15_000 },
    );

  const [busyAction, setBusyAction] = useState<string | null>(null);

  const runPregenAction = async (
    actionKey: string,
    fn: () => Promise<string>,
  ) => {
    setBusyAction(actionKey);
    try {
      const msg = await fn();
      toast.success(msg);
      await Promise.all([mutate(), mutatePregenStatus()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyAction(null);
    }
  };

  const pregenQueue = pregenStatusData?.queue;
  const pregenSchedule = pregenStatusData?.schedule;

  const inventory: AudioInventory | undefined = data?.inventory;
  const summary = inventory?.summary;
  const items = inventory?.items ?? [];

  const statusCounts = useMemo(
    () => inventory?.statusBreakdown ?? null,
    [inventory?.statusBreakdown],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Narration inventory"
        description="Track which stories have human narration uploaded to Cloudinary, which are still in the pregen queue, and which are left to generate."
        actions={
          <Badge variant="outline" className="font-normal">
            Voice: {inventory?.voice ?? "en-US-AvaNeural"}
          </Badge>
        }
      />

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Failed to load narration inventory</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "Unknown error"}
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Audio Pregen Scheduler & Queue Controls */}
      <Card>
        <CardContent className="flex lg:flex-row flex-col lg:justify-between lg:items-center gap-3 pt-6">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sm">
                Audio Pregen Scheduler
              </span>
              <Badge
                variant={pregenSchedule?.isRunning ? "default" : "secondary"}
              >
                {pregenSchedule?.isRunning ? "Running" : "Paused / Off"}
              </Badge>
              {pregenSchedule?.cronExpression ? (
                <Badge variant="outline" className="font-mono text-xs">
                  {pregenSchedule.cronExpression}
                </Badge>
              ) : null}
              {pregenQueue?.isTickRunning ? (
                <Badge variant="outline" className="gap-1">
                  <Loader2 className="size-3 animate-spin" /> Processing tick
                </Badge>
              ) : null}
            </div>
            <p className="text-muted-foreground text-xs">
              {pregenQueue
                ? `Jobs: ${pregenQueue.jobs.queued ?? 0} queued · ${pregenQueue.jobs.processing ?? 0} processing · ${pregenQueue.jobs.failed ?? 0} failed · ${pregenQueue.jobs.completed ?? 0} completed`
                : "Loading queue status…"}
              {pregenSchedule?.nextRun
                ? ` · Next run ${formatDistanceToNow(parseISO(pregenSchedule.nextRun), { addSuffix: true })}`
                : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={busyAction !== null}
              onClick={() =>
                void runPregenAction("scan", async () => {
                  const res = await adminApi.enqueueMissingAudio({
                    triggerNow: false,
                  });
                  return `Scanned ${res.scan.scannedStories} stories - enqueued ${res.scan.enqueued} missing audio unit(s).`;
                })
              }
            >
              {busyAction === "scan" ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <RefreshCw className="mr-1.5 size-3.5" />
              )}
              Scan All Missing
            </Button>

            <Button
              size="sm"
              variant="outline"
              disabled={busyAction !== null}
              onClick={() =>
                void runPregenAction("retry", async () => {
                  const res = await adminApi.retryFailedAudioPregen({
                    resetAttempts: true,
                    triggerNow: false,
                  });
                  return `Re-queued ${res.retry.retried} failed job(s) and recovered ${res.retry.recoveredStale} stale job(s).`;
                })
              }
            >
              {busyAction === "retry" ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <RotateCcw className="mr-1.5 size-3.5" />
              )}
              Retry Failed / Stuck
            </Button>

            <Button
              size="sm"
              variant="outline"
              disabled={busyAction !== null}
              onClick={() =>
                void runPregenAction("tick", async () => {
                  const res = await adminApi.triggerAudioPregenTick();
                  return `Tick done: processed ${res.result.processed}, completed ${res.result.completed}, failed ${res.result.failed}.`;
                })
              }
            >
              {busyAction === "tick" ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <Play className="mr-1.5 size-3.5" />
              )}
              Run Tick Now
            </Button>

            <Button
              size="sm"
              disabled={busyAction !== null}
              onClick={() =>
                void runPregenAction("schedule", async () => {
                  const nextEnabled = !pregenSchedule?.isRunning;
                  const res = await adminApi.updateAudioPregenSchedule({
                    isEnabled: nextEnabled,
                  });
                  return res.schedule.isRunning
                    ? "Audio pregen schedule restarted."
                    : "Audio pregen schedule paused.";
                })
              }
            >
              {busyAction === "schedule" ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : pregenSchedule?.isRunning ? (
                <Pause className="mr-1.5 size-3.5" />
              ) : (
                <Play className="mr-1.5 size-3.5" />
              )}
              {pregenSchedule?.isRunning
                ? "Pause Schedule"
                : "Restart Schedule"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="gap-4 grid sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Uploaded stories"
          value={
            summary
              ? `${summary.readyStories}/${summary.listenableStories}`
              : "-"
          }
          sub={
            summary
              ? `${summary.coveragePercent}% coverage · ${summary.totalMp3Segments} MP3 segments on Cloudinary`
              : undefined
          }
          icon={CheckCircle2}
          loading={isLoading}
        />
        <KpiCard
          title="Left to generate"
          value={summary?.missingStories ?? "-"}
          sub={
            statusCounts
              ? `${statusCounts.queued} queued · ${statusCounts.pending} generating`
              : undefined
          }
          icon={ListTodo}
          loading={isLoading}
        />
        <KpiCard
          title="Pregen queue"
          value={inventory?.pregen.queued ?? "-"}
          sub={
            inventory
              ? `${inventory.pregen.processing} processing · ${inventory.pregen.completed} completed`
              : undefined
          }
          icon={Clock3}
          loading={isLoading}
        />
        <KpiCard
          title="Cloudinary records"
          value={summary?.readyWithCloudinaryUrls ?? "-"}
          sub={
            summary
              ? `${summary.readyEpisodeAudio} episode · ${summary.readyChapterAudio} chapter narrations`
              : undefined
          }
          icon={CloudUpload}
          loading={isLoading}
        />
      </div>

      <div className="flex lg:flex-row flex-col lg:justify-between lg:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="top-1/2 left-3 absolute size-4 text-muted-foreground -translate-y-1/2" />
          <Input
            placeholder="Search story title or author…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={status}
          onValueChange={(value) =>
            setStatus(value as NarrationInventoryStatus | "all")
          }
        >
          <SelectTrigger className="w-full lg:w-56">
            <SelectValue placeholder="Filter status" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
                {statusCounts && option.value !== "all"
                  ? ` (${statusCounts[option.value]})`
                  : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-card border rounded-xl overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <SerialNumberHead />
              <TableHead>Story</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Segments</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Last updated</TableHead>
              <TableHead className="text-right">Studio</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 8 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={8}>
                    <Skeleton className="w-full h-8" />
                  </TableCell>
                </TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-10 text-muted-foreground text-center"
                >
                  No stories match this filter.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item, index) => (
                <TableRow key={item.storyId}>
                  <SerialNumberCell
                    index={index}
                    offset={(page - 1) * pageSize}
                  />
                  <TableCell className="max-w-[260px]">
                    <Link
                      href={`/stories/${item.storyId}`}
                      className="font-medium hover:text-primary hover:underline underline-offset-2 line-clamp-2"
                    >
                      {item.title}
                    </Link>
                    <div className="flex items-center gap-2 mt-1 text-muted-foreground text-xs">
                      <Badge
                        variant="outline"
                        className="text-[10px] capitalize"
                      >
                        {item.storyStatus}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>{item.authorPenName || "-"}</TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      {statusBadge(item.narrationStatus)}
                      {item.pregenStatus && item.narrationStatus !== "ready" ? (
                        <span className="text-muted-foreground text-xs">
                          Pregen: {item.pregenStatus}
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {item.segmentCount > 0 ? item.segmentCount : "-"}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatDuration(item.totalDurationSeconds)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                    {item.audioUpdatedAt
                      ? formatDistanceToNow(parseISO(item.audioUpdatedAt), {
                          addSuffix: true,
                        })
                      : item.pregenUpdatedAt
                        ? formatDistanceToNow(parseISO(item.pregenUpdatedAt), {
                            addSuffix: true,
                          })
                        : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      render={<Link href={`/narration/${item.storyId}`} />}
                    >
                      <Mic className="mr-1.5 size-3.5" />
                      Studio
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <TablePagination
        page={inventory?.pagination.page ?? page}
        totalPages={inventory?.pagination.totalPages ?? 1}
        total={inventory?.pagination.total ?? 0}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        disabled={isLoading}
      />

      {!isLoading && inventory ? (
        <p className="flex items-center gap-2 text-muted-foreground text-xs">
          <Mic className="size-3.5" />
          Auto-refreshes every 30s. Last synced{" "}
          {formatDistanceToNow(parseISO(inventory.generatedAt), {
            addSuffix: true,
          })}
          .
          {summary?.failedStories ? (
            <>
              {" "}
              <XCircle className="inline size-3.5 text-destructive" />
              {summary.failedStories} failed - check Render logs.
            </>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}
