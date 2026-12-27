"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useProtectedSWR } from "@/hooks/use-protected-swr";
import { MoreHorizontal, Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { TablePagination } from "@/components/shared/table-pagination";
import {
  SerialNumberCell,
  SerialNumberHead,
} from "@/components/shared/serial-number-head";
import { useClientPagination } from "@/hooks/use-client-pagination";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { adminApi } from "@/lib/api/admin";
import { moderationActionMessage } from "@/lib/moderation-action-message";
import type { AppUser } from "@/types/admin";
import { formatDistanceToNow } from "date-fns";

export default function UsersPage() {
  const router = useRouter();
  const { data, error, isLoading, mutate } = useProtectedSWR(
    "admin-users",
    () => adminApi.getUsers(),
  );
  const [search, setSearch] = useState("");
  const [confirm, setConfirm] = useState<{
    user: AppUser;
    action: "suspend" | "unsuspend" | "delete" | "reset-password";
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const users = useMemo(() => {
    const list = data?.users ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        u.email?.toLowerCase().includes(q) ||
        u.penName?.toLowerCase().includes(q) ||
        u.firstName?.toLowerCase().includes(q) ||
        u.lastName?.toLowerCase().includes(q),
    );
  }, [data?.users, search]);

  const {
    page,
    setPage,
    pageSize,
    total,
    totalPages,
    paginatedItems: paginatedUsers,
    serialOffset,
    handlePageSizeChange,
  } = useClientPagination(users, { resetKeys: [search] });

  const runAction = async () => {
    if (!confirm) return;
    setActionLoading(true);
    try {
      const { user, action } = confirm;
      if (action === "suspend") await adminApi.suspendUser(user.id);
      if (action === "unsuspend") await adminApi.unsuspendUser(user.id);
      if (action === "delete") await adminApi.deleteUser(user.id);
      if (action === "reset-password") {
        await adminApi.sendPasswordResetEmail(user.email!);
        toast.success(`Password reset email sent to ${user.email}`);
        setConfirm(null);
        return;
      }
      toast.success(moderationActionMessage("User", action));
      await mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setActionLoading(false);
      setConfirm(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Manage reader and author accounts with full activity, engagement, and milestone visibility."
      />

      <div className="relative max-w-md">
        <Search className="top-1/2 left-3 absolute size-4 text-muted-foreground -translate-y-1/2" />
        <Input
          placeholder="Search email, pen name, or name…"
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="space-y-4">
        <div className="bg-card border rounded-xl overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <SerialNumberHead />
                <TableHead>User</TableHead>
                <TableHead className="hidden lg:table-cell text-right">
                  Stories
                </TableHead>
                <TableHead className="hidden xl:table-cell text-right">
                  Episodes
                </TableHead>
                <TableHead className="hidden xl:table-cell text-right">
                  Chapters
                </TableHead>
                <TableHead className="hidden md:table-cell text-right">
                  Read
                </TableHead>
                <TableHead className="hidden lg:table-cell text-right">
                  Engagement
                </TableHead>
                <TableHead className="hidden sm:table-cell">Level</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">
                  Last active
                </TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={11}>
                      <Skeleton className="w-full h-8" />
                    </TableCell>
                  </TableRow>
                ))
              ) : error ? (
                <TableRow>
                  <TableCell
                    colSpan={11}
                    className="py-8 text-destructive text-center"
                  >
                    Failed to load users
                  </TableCell>
                </TableRow>
              ) : paginatedUsers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={11}
                    className="py-8 text-muted-foreground text-center"
                  >
                    No users found
                  </TableCell>
                </TableRow>
              ) : (
                paginatedUsers.map((user, index) => (
                  <TableRow key={user.id}>
                    <SerialNumberCell index={index} offset={serialOffset} />
                    <TableCell>
                      <Link
                        href={`/users/${user.id}`}
                        className="font-medium hover:text-primary hover:underline"
                      >
                        {user.penName ||
                          [user.firstName, user.lastName]
                            .filter(Boolean)
                            .join(" ") ||
                          "-"}
                      </Link>
                      <p className="max-w-[200px] text-muted-foreground text-xs truncate">
                        {user.email}
                      </p>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell tabular-nums text-right">
                      {user.stats?.storiesWritten ?? 0}
                    </TableCell>
                    <TableCell className="hidden xl:table-cell tabular-nums text-right">
                      {user.stats?.episodesWritten ?? 0}
                    </TableCell>
                    <TableCell className="hidden xl:table-cell tabular-nums text-right">
                      {user.stats?.chaptersWritten ?? 0}
                    </TableCell>
                    <TableCell className="hidden md:table-cell tabular-nums text-right">
                      {user.stats?.storiesRead ?? 0}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-right">
                      <span className="tabular-nums text-muted-foreground text-xs">
                        {user.stats?.likesReceived ?? 0} likes ·{" "}
                        {user.stats?.commentsReceived ?? 0} comments
                      </span>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <div className="flex flex-col gap-1">
                        {user.readerLevel ? (
                          <Badge
                            variant="secondary"
                            className="w-fit text-[10px]"
                          >
                            {user.readerLevel}
                          </Badge>
                        ) : null}
                        {user.writerLevel ? (
                          <Badge
                            variant="outline"
                            className="w-fit text-[10px]"
                          >
                            {user.writerLevel}
                          </Badge>
                        ) : null}
                        {!user.readerLevel && !user.writerLevel ? (
                          <span className="text-muted-foreground text-xs">
                            -
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        {user.isPremium ? (
                          <Badge className="w-fit text-[10px]">Premium</Badge>
                        ) : null}
                        {user.deletedAt ? (
                          <Badge variant="secondary">Deleted</Badge>
                        ) : user.isSuspended ? (
                          <Badge variant="destructive">Suspended</Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-green-200 w-fit text-green-700"
                          >
                            Active
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground text-sm whitespace-nowrap">
                      {user.lastActiveAt
                        ? formatDistanceToNow(new Date(user.lastActiveAt), {
                            addSuffix: true,
                          })
                        : "-"}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger className="inline-flex justify-center items-center hover:bg-accent rounded-md outline-none size-8">
                          <MoreHorizontal className="size-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => router.push(`/users/${user.id}`)}
                          >
                            View profile
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              setConfirm({ user, action: "reset-password" })
                            }
                          >
                            Send password reset
                          </DropdownMenuItem>
                          {user.isSuspended ? (
                            <DropdownMenuItem
                              onClick={() =>
                                setConfirm({ user, action: "unsuspend" })
                              }
                            >
                              Unsuspend
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onClick={() =>
                                setConfirm({ user, action: "suspend" })
                              }
                            >
                              Suspend
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() =>
                              setConfirm({ user, action: "delete" })
                            }
                          >
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <TablePagination
          page={page}
          totalPages={totalPages}
          total={total}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={handlePageSizeChange}
          disabled={isLoading}
        />
      </div>

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={
          confirm?.action === "delete"
            ? "Delete user?"
            : confirm?.action === "suspend"
              ? "Suspend user?"
              : confirm?.action === "unsuspend"
                ? "Unsuspend user?"
                : "Send password reset?"
        }
        description={
          confirm?.action === "reset-password"
            ? `A password reset email will be sent to ${confirm?.user.email}. They will receive a link to set a new password.`
            : `This will ${confirm?.action} ${confirm?.user.email}.`
        }
        confirmLabel={
          confirm?.action === "delete"
            ? "Delete"
            : confirm?.action === "suspend"
              ? "Suspend"
              : confirm?.action === "unsuspend"
                ? "Unsuspend"
                : "Send email"
        }
        destructive={
          confirm?.action === "delete" || confirm?.action === "suspend"
        }
        loading={actionLoading}
        onConfirm={runAction}
      />
    </div>
  );
}
