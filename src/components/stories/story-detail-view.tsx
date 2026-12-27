"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useProtectedSWR } from "@/hooks/use-protected-swr";
import {
  ArrowLeft,
  BookOpen,
  Eye,
  Heart,
  ImagePlus,
  Loader2,
  MessageSquare,
  Mic,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { PageHeader } from "@/components/shared/page-header";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { adminApi } from "@/lib/api/admin";
import { moderationActionMessage } from "@/lib/moderation-action-message";
import type {
  AdminChapter,
  AdminEpisode,
  AdminStoryDetail,
  StoryCommentDetail,
} from "@/types/admin";
import { StoryEditDialog } from "@/components/stories/story-edit-dialog";
import { MediaPickerDialog } from "@/components/media/media-picker-dialog";
import { ChapterEditDialog } from "@/components/content/chapter-edit-dialog";
import { EpisodeEditDialog } from "@/components/content/episode-edit-dialog";
import { StoryAudioStudio } from "@/components/narration/story-audio-studio";
import { useRef, useState } from "react";

function HtmlBlock({ html, label }: { html?: string | null; label: string }) {
  if (!html?.trim()) {
    return (
      <p className="text-muted-foreground text-sm italic">
        No {label} provided.
      </p>
    );
  }
  return (
    <div
      className="bg-card p-4 border rounded-lg admin-rich-text"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function MetaItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
        {label}
      </p>
      <div className="text-sm">{value}</div>
    </div>
  );
}

function CommentRow({
  comment,
  depth = 0,
}: {
  comment: StoryCommentDetail;
  depth?: number;
}) {
  return (
    <div className={depth > 0 ? "ml-6 border-l pl-4 mt-3" : "mt-3 first:mt-0"}>
      <div className="bg-muted/30 p-3 border rounded-lg">
        <p className="text-sm">{comment.content}</p>
        <p className="mt-2 text-muted-foreground text-xs">
          {comment.user?.penName || comment.user?.email || "Unknown user"}
          {comment.createdAt
            ? ` · ${format(new Date(comment.createdAt), "MMM d, yyyy HH:mm")}`
            : ""}
        </p>
      </div>
      {comment.replies?.map((reply) => (
        <CommentRow key={reply.id} comment={reply} depth={depth + 1} />
      ))}
    </div>
  );
}

interface StoryDetailViewProps {
  storyId: string;
}

export function StoryDetailView({ storyId }: StoryDetailViewProps) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState<AdminChapter | null>(
    null,
  );
  const [editingEpisode, setEditingEpisode] = useState<AdminEpisode | null>(
    null,
  );
  const [confirmAction, setConfirmAction] = useState<
    "suspend" | "unsuspend" | "delete" | null
  >(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [coverUpdating, setCoverUpdating] = useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const handleQuickCoverUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setCoverUpdating(true);
    try {
      const uploaded = await adminApi.uploadAdminImage(file, "story-covers");
      await adminApi.updateStory(storyId, { imageUrl: uploaded.imageUrl });
      toast.success("Story cover image updated");
      await mutate();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update cover",
      );
    } finally {
      setCoverUpdating(false);
      event.target.value = "";
    }
  };

  const handleDeleteCover = async () => {
    setCoverUpdating(true);
    try {
      await adminApi.deleteStoryImage(storyId);
      toast.success("Story cover image deleted");
      await mutate();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete cover",
      );
    } finally {
      setCoverUpdating(false);
    }
  };

  const {
    data: story,
    isLoading,
    error,
    mutate,
  } = useProtectedSWR(["story-detail", storyId], () =>
    adminApi.getStory(storyId),
  );

  const { data: chapters } = useProtectedSWR(["story-chapters", storyId], () =>
    adminApi.getStoryChapters(storyId),
  );

  const { data: episodes } = useProtectedSWR(["story-episodes", storyId], () =>
    adminApi.getStoryEpisodes(storyId),
  );

  const { data: comments } = useProtectedSWR(["story-comments", storyId], () =>
    adminApi.getStoryComments(storyId),
  );

  const runAction = async () => {
    if (!confirmAction || !story) return;
    setActionLoading(true);
    try {
      if (confirmAction === "suspend") await adminApi.suspendStory(story.id);
      if (confirmAction === "unsuspend")
        await adminApi.unsuspendStory(story.id);
      if (confirmAction === "delete") {
        await adminApi.deleteStory(story.id);
        toast.success("Story deleted");
        router.push("/stories");
        return;
      }
      toast.success(
        moderationActionMessage("Story", confirmAction, {
          deletePastTense: "deleted",
        }),
      );
      await mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="w-64 h-8" />
        <Skeleton className="w-full h-48" />
        <Skeleton className="w-full h-96" />
      </div>
    );
  }

  if (error || !story) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" render={<Link href="/stories" />}>
          <ArrowLeft className="mr-2 size-4" />
          Back to stories
        </Button>
        <p className="text-destructive">Failed to load story.</p>
      </div>
    );
  }

  const authorLabel = story.anonymous
    ? "Anonymous"
    : story.author?.penName ||
      [story.author?.firstName, story.author?.lastName]
        .filter(Boolean)
        .join(" ") ||
      story.author?.email ||
      story.authorId ||
      "-";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" render={<Link href="/stories" />}>
          <ArrowLeft className="mr-2 size-4" />
          Stories
        </Button>
      </div>

      <PageHeader
        title={story.title}
        description={`Story ID: ${story.id}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil className="mr-2 size-4" />
              Edit
            </Button>
            {story.isSuspended ? (
              <Button
                variant="outline"
                onClick={() => setConfirmAction("unsuspend")}
              >
                Unsuspend
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => setConfirmAction("suspend")}
              >
                Suspend
              </Button>
            )}
            <Button
              variant="destructive"
              onClick={() => setConfirmAction("delete")}
            >
              <Trash2 className="mr-2 size-4" />
              Delete
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        <Badge variant="outline" className="capitalize">
          {story.storyStatus || "unknown"}
        </Badge>
        {story.isSuspended ? (
          <Badge variant="destructive">Suspended</Badge>
        ) : null}
        {story.onlyOnStorytime ? (
          <Badge variant="secondary">Storytime Exclusive</Badge>
        ) : null}
        {story.anonymous ? <Badge variant="secondary">Anonymous</Badge> : null}
        {story.trigger ? (
          <Badge variant="destructive">18+ Trigger</Badge>
        ) : null}
        {story.copyright ? <Badge variant="outline">Copyright</Badge> : null}
        {story.chapter ? <Badge variant="outline">Chapters</Badge> : null}
        {episodes?.length ? <Badge variant="outline">Episodes</Badge> : null}
      </div>

      <div className="gap-4 grid lg:grid-cols-[240px_1fr]">
        <div className="space-y-2">
          <input
            ref={coverInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            className="hidden"
            onChange={handleQuickCoverUpload}
          />
          {story.imageUrl ? (
            <div className="bg-muted border rounded-xl overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={story.imageUrl}
                alt={story.title}
                className="w-full object-cover aspect-[3/4]"
                onError={(e) => {
                  e.currentTarget.src = "";
                  e.currentTarget.alt = "Cover unavailable";
                }}
              />
            </div>
          ) : (
            <div className="flex justify-center items-center bg-muted border rounded-xl aspect-[3/4] text-muted-foreground">
              <BookOpen className="opacity-40 size-10" />
            </div>
          )}
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="flex-1"
              onClick={() => coverInputRef.current?.click()}
              disabled={coverUpdating}
            >
              {coverUpdating ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <ImagePlus className="mr-1.5 size-3.5" />
              )}
              {story.imageUrl ? "Change" : "Upload"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCoverPickerOpen(true)}
              disabled={coverUpdating}
              title="Choose from Media Library"
            >
              Library
            </Button>
            {story.imageUrl ? (
              <Button
                size="sm"
                variant="outline"
                className="text-destructive hover:text-destructive"
                onClick={handleDeleteCover}
                disabled={coverUpdating}
              >
                <Trash2 className="size-3.5" />
              </Button>
            ) : null}
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Story metadata</CardTitle>
          </CardHeader>
          <CardContent className="gap-4 grid sm:grid-cols-2 lg:grid-cols-3">
            <MetaItem label="Author" value={authorLabel} />
            {story.anonymous && story.authorId ? (
              <MetaItem
                label="Author ID"
                value={
                  <span className="font-mono text-xs">{story.authorId}</span>
                }
              />
            ) : null}
            <MetaItem
              label="Language"
              value={
                <span className="capitalize">{story.language || "-"}</span>
              }
            />
            <MetaItem
              label="Created"
              value={
                story.createdAt
                  ? format(new Date(story.createdAt), "MMM d, yyyy HH:mm")
                  : "-"
              }
            />
            <MetaItem
              label="Updated"
              value={
                story.updatedAt
                  ? format(new Date(story.updatedAt), "MMM d, yyyy HH:mm")
                  : "-"
              }
            />
            <MetaItem
              label="Genres"
              value={
                story.genres?.length ? (
                  <div className="flex flex-wrap gap-1">
                    {story.genres.map((g) => (
                      <Badge key={g} variant="secondary" className="capitalize">
                        {g}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  "-"
                )
              }
            />
            {story.collaborate?.length ? (
              <MetaItem
                label="Collaborators"
                value={story.collaborate.join(", ")}
              />
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div className="gap-4 grid sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Heart className="size-5 text-muted-foreground" />
            <div>
              <p className="font-bold text-2xl">{story.likeCount ?? 0}</p>
              <p className="text-muted-foreground text-xs">Likes</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <MessageSquare className="size-5 text-muted-foreground" />
            <div>
              <p className="font-bold text-2xl">{story.commentCount ?? 0}</p>
              <p className="text-muted-foreground text-xs">Comments</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Eye className="size-5 text-muted-foreground" />
            <div>
              <p className="font-bold text-2xl">{story.viewCount ?? 0}</p>
              <p className="text-muted-foreground text-xs">Reads</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="content">
        <TabsList>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="description">Description</TabsTrigger>
          {story.chapter && chapters?.length ? (
            <TabsTrigger value="chapters">
              Chapters ({chapters.length})
            </TabsTrigger>
          ) : null}
          {episodes?.length ? (
            <TabsTrigger value="episodes">
              Episodes ({episodes.length})
            </TabsTrigger>
          ) : null}
          <TabsTrigger value="comments">
            Comments ({comments?.length ?? story.commentCount ?? 0})
          </TabsTrigger>
          <TabsTrigger value="narration" className="gap-1.5">
            <Mic className="size-3.5" />
            Narration Studio
          </TabsTrigger>
        </TabsList>

        <TabsContent value="content" className="mt-4">
          <HtmlBlock html={story.content} label="content" />
        </TabsContent>

        <TabsContent value="description" className="mt-4">
          <HtmlBlock html={story.description} label="description" />
        </TabsContent>

        {story.chapter && chapters?.length ? (
          <TabsContent value="chapters" className="space-y-4 mt-4">
            {chapters.map((ch) => (
              <Card key={ch.id}>
                <CardHeader className="flex flex-row justify-between items-center gap-2 pb-2">
                  <CardTitle className="text-base">
                    Ch. {ch.chapterNumber}: {ch.title}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setEditingChapter({
                          ...ch,
                          storyId: story.id,
                          storyTitle: story.title,
                        })
                      }
                    >
                      <Pencil className="mr-1.5 size-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      render={<Link href={`/chapters/${ch.id}`} />}
                    >
                      Open
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <HtmlBlock html={ch.content} label="chapter content" />
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        ) : null}

        {episodes?.length ? (
          <TabsContent value="episodes" className="space-y-4 mt-4">
            {episodes.map((ep) => (
              <Card key={ep.id}>
                <CardHeader className="flex flex-row justify-between items-center gap-2 pb-2">
                  <CardTitle className="text-base">
                    Ep. {ep.episodeNumber}: {ep.title}
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setEditingEpisode({
                          ...ep,
                          storyId: story.id,
                          storyTitle: story.title,
                        })
                      }
                    >
                      <Pencil className="mr-1.5 size-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      render={<Link href={`/episodes/${ep.id}`} />}
                    >
                      Open
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <HtmlBlock html={ep.content} label="episode content" />
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        ) : null}

        <TabsContent value="comments" className="mt-4">
          {comments?.length ? (
            <div className="p-4 border rounded-xl">
              {comments.map((c) => (
                <CommentRow key={c.id} comment={c} />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm italic">No comments.</p>
          )}
        </TabsContent>

        <TabsContent value="narration" className="mt-4">
          <StoryAudioStudio
            storyId={storyId}
            onContentUpdated={() => mutate()}
          />
        </TabsContent>
      </Tabs>

      <StoryEditDialog
        story={story as AdminStoryDetail}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSaved={() => mutate()}
      />

      <ChapterEditDialog
        chapter={editingChapter}
        open={!!editingChapter}
        onOpenChange={(open) => !open && setEditingChapter(null)}
        onSaved={() => mutate()}
      />

      <EpisodeEditDialog
        episode={editingEpisode}
        open={!!editingEpisode}
        onOpenChange={(open) => !open && setEditingEpisode(null)}
        onSaved={() => mutate()}
      />

      <ConfirmDialog
        open={!!confirmAction}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        title={
          confirmAction === "delete"
            ? "Delete story permanently?"
            : confirmAction === "suspend"
              ? "Suspend story?"
              : "Unsuspend story?"
        }
        description={`"${story.title}" will be ${confirmAction}${confirmAction === "delete" ? " permanently" : ""}.`}
        confirmLabel={
          confirmAction === "delete"
            ? "Delete"
            : confirmAction === "suspend"
              ? "Suspend"
              : "Unsuspend"
        }
        destructive={confirmAction === "delete" || confirmAction === "suspend"}
        loading={actionLoading}
        onConfirm={runAction}
      />

      <MediaPickerDialog
        open={coverPickerOpen}
        onOpenChange={setCoverPickerOpen}
        defaultFolder="story-covers"
        title="Choose Story Cover from Media Library"
        onSelect={async (item) => {
          setCoverUpdating(true);
          try {
            await adminApi.updateStory(storyId, { imageUrl: item.url });
            toast.success("Story cover updated from Media Library");
            await mutate();
          } catch (err) {
            toast.error(
              err instanceof Error ? err.message : "Failed to update cover",
            );
          } finally {
            setCoverUpdating(false);
          }
        }}
      />
    </div>
  );
}
