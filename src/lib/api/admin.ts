import { apiRequest } from "./client";
import { compressImageFile } from "../compress-image";
import type {
  AdminComment,
  AdminCommentType,
  AdminEpisode,
  AdminChapter,
  AdminStory,
  AdminStoryDetail,
  AdminUser,
  AppUser,
  AdminUserDetail,
  AudioInventory,
  AdminAudioUnitView,
  AdminMediaLibraryResponse,
  AdminSecurityOverview,
  AdminStoryAudioStudio,
  AdminUserSearchItem,
  MailProviderItem,
  MailProviderPreset,
  MailProviderType,
  MediaAssetStatus,
  MediaFolderItem,
  DatabaseBackupStatusResponse,
  DatabaseBackupItem,
  PushDiagnostics,
  EmailDeliveryLog,
  EmailTemplate,
  EmailTemplateSummary,
  FaqItem,
  GenreAdminItem,
  DashboardAnalytics,
  GoogleAnalyticsOverview,
  NarrationInventoryStatus,
  PaymentAuditLog,
  PaymentRecord,
  ReportsOverview,
  StoryChapterDetail,
  StoryCommentDetail,
  StoryEpisodeDetail,
  SubscriptionOverview,
  SubscriptionPlanOption,
  SubscriptionRecord,
  SupportItem,
  TermsItem,
  AmbassadorApplicationItem,
  AmbassadorApplicationStatus,
  AmbassadorLeaderboardResponse,
  AmbassadorLeaderboardScope,
  AmbassadorMonthlyReportItem,
  AmbassadorMonthlyReportStatus,
  PopularitySettings,
  StoryDeletionRequestItem,
  StoryDeletionRequestStatus,
} from "@/types/admin";

type GenresListPayload = string[] | { genres?: string[] };

function normalizeGenreNames(
  payload: GenresListPayload | null | undefined,
): string[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  return payload.genres ?? [];
}

export const adminApi = {
  getReportsOverview: () =>
    apiRequest<{ message: string; report: ReportsOverview }>(
      "admin/reports/overview",
    ),

  getDashboardAnalytics: (days = 30) =>
    apiRequest<{ message: string; analytics: DashboardAnalytics }>(
      `admin/analytics/dashboard?days=${days}`,
      { silent: true },
    ),

  getGoogleAnalyticsOverview: (days: 7 | 28 | 90 = 28) =>
    apiRequest<{ message: string; analytics: GoogleAnalyticsOverview }>(
      `admin/analytics/google?days=${days}`,
      { silent: true },
    ),

  getAudioInventory: (params?: {
    page?: number;
    limit?: number;
    status?: NarrationInventoryStatus | "all";
    search?: string;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.limit) searchParams.set("limit", String(params.limit));
    if (params?.status) searchParams.set("status", params.status);
    if (params?.search?.trim())
      searchParams.set("search", params.search.trim());
    const qs = searchParams.toString();
    return apiRequest<{ message: string; inventory: AudioInventory }>(
      `admin/analytics/audio-inventory${qs ? `?${qs}` : ""}`,
    );
  },

  getUsers: () =>
    apiRequest<{ message: string; count: number; users: AppUser[] }>(
      "admin/users",
    ),

  getUser: (id: string) => apiRequest<AdminUserDetail>(`admin/users/${id}`),

  suspendUser: (id: string) =>
    apiRequest<{ message: string }>(`admin/users/${id}/suspend`, {
      method: "PATCH",
    }),

  unsuspendUser: (id: string) =>
    apiRequest<{ message: string }>(`admin/users/${id}/unsuspend`, {
      method: "PATCH",
    }),

  deleteUser: (id: string) =>
    apiRequest<{ message: string }>(`admin/users/${id}`, { method: "DELETE" }),

  sendPasswordResetEmail: (email: string) =>
    apiRequest<{ message: string }>("auth/forgot-password", {
      method: "POST",
      body: { email },
    }),

  setUserPassword: (userId: string, newPassword: string) =>
    apiRequest<{ message: string }>(`admin/users/${userId}/password`, {
      method: "PATCH",
      body: { newPassword },
    }),

  getDeletionRequests: () =>
    apiRequest<{ message: string; count: number; users: AppUser[] }>(
      "admin/users/deletion-requests",
    ),

  approveDeletion: (id: string) =>
    apiRequest<{ message: string }>(`admin/users/${id}/approve-deletion`, {
      method: "POST",
    }),

  revokeDeletion: (id: string) =>
    apiRequest<{ message: string }>(`admin/users/${id}/revoke-deletion`, {
      method: "POST",
    }),

  getStories: (params?: {
    page?: number;
    limit?: number;
    genres?: string[];
    search?: string;
    status?: string;
  }) => {
    const search = new URLSearchParams();
    if (params?.page) search.set("page", String(params.page));
    if (params?.limit) search.set("limit", String(params.limit));
    if (params?.search?.trim()) search.set("search", params.search.trim());
    if (params?.status && params.status !== "all")
      search.set("status", params.status);
    params?.genres?.forEach((g) => search.append("genres", g));
    const qs = search.toString();
    return apiRequest<{
      stories: AdminStory[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`admin/stories${qs ? `?${qs}` : ""}`);
  },

  updateStory: (id: string, data: Partial<AdminStory>) =>
    apiRequest<{ message: string; story: AdminStory }>(`admin/stories/${id}`, {
      method: "PATCH",
      body: data,
    }),

  suspendStory: (id: string) =>
    apiRequest<{ message: string }>(`admin/stories/${id}/suspend`, {
      method: "PATCH",
    }),

  unsuspendStory: (id: string) =>
    apiRequest<{ message: string }>(`admin/stories/${id}/unsuspend`, {
      method: "PATCH",
    }),

  deleteStory: (id: string) =>
    apiRequest<{ message: string }>(`admin/stories/${id}`, {
      method: "DELETE",
    }),

  getStory: (id: string) => apiRequest<AdminStoryDetail>(`stories/${id}`),

  getStoryChapters: (id: string) =>
    apiRequest<StoryChapterDetail[]>(`stories/${id}/chapters`),

  getStoryEpisodes: (id: string) =>
    apiRequest<StoryEpisodeDetail[]>(`stories/${id}/episodes`),

  getStoryComments: (id: string) =>
    apiRequest<StoryCommentDetail[]>(`stories/${id}/comments`),

  getEpisodes: () =>
    apiRequest<{ episodes: AdminEpisode[]; count: number }>("admin/episodes"),

  getEpisode: (id: string) => apiRequest<AdminEpisode>(`admin/episodes/${id}`),

  updateEpisode: (
    id: string,
    data: Partial<Pick<AdminEpisode, "title" | "content" | "episodeNumber">>,
  ) =>
    apiRequest<AdminEpisode>(`admin/episodes/${id}`, {
      method: "PUT",
      body: data,
    }),

  deleteEpisode: (id: string) =>
    apiRequest<{ message: string }>(`admin/episodes/${id}`, {
      method: "DELETE",
    }),

  getChapters: () =>
    apiRequest<{ chapters: AdminChapter[]; count: number }>("admin/chapters"),

  getChapter: (id: string) => apiRequest<AdminChapter>(`admin/chapters/${id}`),

  updateChapter: (
    id: string,
    data: Partial<Pick<AdminChapter, "title" | "content" | "chapterNumber">>,
  ) =>
    apiRequest<AdminChapter>(`admin/chapters/${id}`, {
      method: "PUT",
      body: data,
    }),

  deleteChapter: (id: string) =>
    apiRequest<{ message: string }>(`admin/chapters/${id}`, {
      method: "DELETE",
    }),

  getComments: async (type?: AdminCommentType) => {
    const qs = type ? `?type=${type}` : "";
    const response = await apiRequest<{
      comments?: AdminComment[];
      count?: number;
      total?: number;
      breakdown?: { story: number; episode: number; chapter: number };
    }>(`admin/comments${qs}`);
    const comments = response.comments ?? [];
    return {
      comments,
      count: response.count ?? response.total ?? comments.length,
      breakdown: response.breakdown,
    };
  },

  getComment: (type: AdminCommentType, id: string) =>
    apiRequest<AdminComment>(`admin/comments/${type}/${id}`),

  updateComment: (
    type: AdminCommentType,
    id: string,
    data: { content: string },
  ) =>
    apiRequest<AdminComment>(`admin/comments/${type}/${id}`, {
      method: "PUT",
      body: data,
    }),

  deleteComment: (type: AdminCommentType, id: string) => {
    switch (type) {
      case "episode":
        return apiRequest<{ message: string }>(`admin/comments/episode/${id}`, {
          method: "DELETE",
        });
      case "chapter":
        return apiRequest<{ message: string }>(`admin/comments/chapter/${id}`, {
          method: "DELETE",
        });
      default:
        return apiRequest<{ message: string }>(`admin/comments/story/${id}`, {
          method: "DELETE",
        });
    }
  },

  deleteStoryComment: (id: string) =>
    apiRequest<{ message: string }>(`admin/comments/story/${id}`, {
      method: "DELETE",
    }),

  deleteEpisodeComment: (id: string) =>
    apiRequest<{ message: string }>(`admin/comments/episode/${id}`, {
      method: "DELETE",
    }),

  deleteChapterComment: (id: string) =>
    apiRequest<{ message: string }>(`admin/comments/chapter/${id}`, {
      method: "DELETE",
    }),

  getAdmins: async () => {
    const result = await apiRequest<
      { message: string; count: number; admins: AdminUser[] } | AdminUser[]
    >("admin");
    return Array.isArray(result) ? result : (result.admins ?? []);
  },

  getAdmin: (id: string) =>
    apiRequest<{ message: string; admin: AdminUser }>(`admin/${id}`),

  createAdmin: (data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: string;
  }) =>
    apiRequest<{ message: string; admin: AdminUser }>("admin", {
      method: "POST",
      body: data,
    }),

  updateAdmin: (
    id: string,
    data: Partial<Pick<AdminUser, "firstName" | "lastName" | "email" | "role">>,
  ) =>
    apiRequest<{ message: string; admin: AdminUser }>(`admin/${id}`, {
      method: "PATCH",
      body: data,
    }),

  suspendAdmin: (id: string) =>
    apiRequest<{ message: string }>(`admin/${id}/suspend`, { method: "PATCH" }),

  unsuspendAdmin: (id: string) =>
    apiRequest<{ message: string }>(`admin/${id}/unsuspend`, {
      method: "PATCH",
    }),

  deleteAdmin: (id: string) =>
    apiRequest<{ message: string }>(`admin/${id}`, { method: "DELETE" }),

  sendNotification: (data: {
    title: string;
    message: string;
    type: string;
    userId?: string;
    email?: string;
    sendEmail?: boolean;
  }) =>
    apiRequest<{ message: string }>("admin/notifications", {
      method: "POST",
      body: data,
    }),

  sendBulkNotification: (data: {
    title: string;
    message: string;
    type: string;
    emails?: string[];
    userIds?: string[];
    sendEmail?: boolean;
  }) =>
    apiRequest<{
      message: string;
      created: number;
      failed: number;
      externalEmailsSent?: number;
    }>("admin/notifications/bulk", { method: "POST", body: data }),

  getSubscriptionOverview: () =>
    apiRequest<SubscriptionOverview>("admin/subscriptions/overview"),

  getPayments: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    userId?: string;
  }) => {
    const search = new URLSearchParams();
    if (params?.page) search.set("page", String(params.page));
    if (params?.limit) search.set("limit", String(params.limit));
    if (params?.status) search.set("status", params.status);
    if (params?.userId) search.set("userId", params.userId);
    const qs = search.toString();
    const response = await apiRequest<{
      items: PaymentRecord[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`admin/subscriptions/payments${qs ? `?${qs}` : ""}`);
    return {
      payments: response.items,
      total: response.total,
      page: response.page,
      limit: response.limit,
      totalPages: response.totalPages,
    };
  },

  getSubscriptionRecords: async (params?: {
    page?: number;
    limit?: number;
  }) => {
    const search = new URLSearchParams();
    if (params?.page) search.set("page", String(params.page));
    if (params?.limit) search.set("limit", String(params.limit));
    const qs = search.toString();
    const response = await apiRequest<{
      items: SubscriptionRecord[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`admin/subscriptions/records${qs ? `?${qs}` : ""}`);
    return {
      subscriptions: response.items,
      total: response.total,
      page: response.page,
      limit: response.limit,
      totalPages: response.totalPages,
    };
  },

  getSubscriptionPlans: () =>
    apiRequest<{ plans: SubscriptionPlanOption[]; currency: string }>(
      "admin/subscriptions/plans",
    ),

  cancelUserSubscription: (subscriptionId: string) =>
    apiRequest<{ cancelled: boolean; message: string; expiresAt?: string }>(
      `admin/subscriptions/records/${subscriptionId}/cancel`,
      { method: "POST" },
    ),

  reactivateUserSubscription: (subscriptionId: string) =>
    apiRequest<{ reactivated: boolean; message: string; expiresAt?: string }>(
      `admin/subscriptions/records/${subscriptionId}/reactivate`,
      { method: "POST" },
    ),

  upgradeUserSubscription: (subscriptionId: string, planCode: string) =>
    apiRequest<{
      upgraded: boolean;
      requiresPayment: boolean;
      message: string;
      authorizationUrl?: string;
      reference?: string;
      planCode?: string;
      planName?: string;
      expiresAt?: string;
    }>(`admin/subscriptions/records/${subscriptionId}/upgrade`, {
      method: "POST",
      body: { planCode },
    }),

  getSubscriptionAuditLogs: (params?: { page?: number; limit?: number }) => {
    const search = new URLSearchParams();
    if (params?.page) search.set("page", String(params.page));
    if (params?.limit) search.set("limit", String(params.limit));
    const qs = search.toString();
    return apiRequest<{
      items: PaymentAuditLog[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`admin/subscriptions/audit-logs${qs ? `?${qs}` : ""}`);
  },

  getEmailTemplates: () =>
    apiRequest<EmailTemplateSummary[]>("admin/email-templates"),

  bulkToggleEmailTemplates: (isActive: boolean) =>
    apiRequest<{ updated: number }>("admin/email-templates/bulk-toggle", {
      method: "POST",
      body: { isActive },
    }),

  syncEmailTemplates: () =>
    apiRequest<{
      inserted: number;
      totalDefaults: number;
      totalInDatabase: number;
    }>("admin/email-templates/sync-defaults", { method: "POST" }),

  getEmailTemplate: (slug: string) =>
    apiRequest<EmailTemplate>(`admin/email-templates/${slug}`),

  updateEmailTemplate: (
    slug: string,
    data: Partial<
      Pick<EmailTemplate, "subject" | "bodyHtml" | "bodyText" | "isActive">
    >,
  ) =>
    apiRequest<EmailTemplate>(`admin/email-templates/${slug}`, {
      method: "PUT",
      body: data,
    }),

  previewEmailTemplate: (slug: string, variables?: Record<string, string>) =>
    apiRequest<{ subject: string; html: string; text?: string }>(
      `admin/email-templates/${slug}/preview`,
      { method: "POST", body: { variables: variables ?? {} } },
    ),

  getEmailDeliveryLogs: (params?: {
    page?: number;
    limit?: number;
    templateSlug?: string;
  }) => {
    const search = new URLSearchParams();
    if (params?.page) search.set("page", String(params.page));
    if (params?.limit) search.set("limit", String(params.limit));
    if (params?.templateSlug) search.set("templateSlug", params.templateSlug);
    const qs = search.toString();
    return apiRequest<{ data: EmailDeliveryLog[]; total: number }>(
      `admin/email-templates/delivery-logs${qs ? `?${qs}` : ""}`,
    );
  },

  getFaqs: async () => {
    const response = await apiRequest<{ faqs?: FaqItem[]; total?: number }>(
      "faqs/admin/all",
    );
    return response.faqs ?? [];
  },

  createFaq: (data: Partial<FaqItem>) =>
    apiRequest<FaqItem>("faqs", { method: "POST", body: data }),

  updateFaq: (id: string, data: Partial<FaqItem>) =>
    apiRequest<FaqItem>(`faqs/${id}`, { method: "PUT", body: data }),

  deleteFaq: (id: string) =>
    apiRequest<{ message: string }>(`faqs/${id}`, { method: "DELETE" }),

  getSupport: () => apiRequest<SupportItem[]>("support/admin/all"),

  createSupport: (data: Partial<SupportItem>) =>
    apiRequest<SupportItem>("support", { method: "POST", body: data }),

  updateSupport: (id: string, data: Partial<SupportItem>) =>
    apiRequest<SupportItem>(`support/${id}`, { method: "PUT", body: data }),

  deleteSupport: (id: string) =>
    apiRequest<{ message: string }>(`support/${id}`, { method: "DELETE" }),

  getTerms: async () => {
    const response = await apiRequest<{
      policies?: TermsItem[];
      total?: number;
    }>("terms-and-policy/admin/all");
    return response.policies ?? [];
  },

  createTerms: (data: Partial<TermsItem>) =>
    apiRequest<TermsItem>("terms-and-policy", { method: "POST", body: data }),

  updateTerms: (id: string, data: Partial<TermsItem>) =>
    apiRequest<TermsItem>(`terms-and-policy/${id}`, {
      method: "PUT",
      body: data,
    }),

  deleteTerms: (id: string) =>
    apiRequest<{ message: string }>(`terms-and-policy/${id}`, {
      method: "DELETE",
    }),

  getGenres: async () => {
    const res = await apiRequest<GenresListPayload>("stories/genres");
    return normalizeGenreNames(res);
  },

  getAvailableGenres: async () => {
    try {
      const adminRes = await apiRequest<{
        genres?: GenreAdminItem[];
      }>("admin/genres");
      const fromAdmin = (adminRes.genres ?? [])
        .filter((genre) => genre.isActive)
        .map((genre) => genre.name);
      if (fromAdmin.length > 0) return fromAdmin;
    } catch {
      // Fall back to public endpoint when admin route is unavailable.
    }

    const res = await apiRequest<GenresListPayload>("stories/genres");
    return normalizeGenreNames(res);
  },

  getAdminGenres: () =>
    apiRequest<{
      message: string;
      genres: GenreAdminItem[];
      count: number;
    }>("admin/genres"),

  createGenre: (data: {
    name: string;
    sortOrder?: number;
    isActive?: boolean;
  }) =>
    apiRequest<{ message: string; genre: GenreAdminItem }>("admin/genres", {
      method: "POST",
      body: data,
    }),

  updateGenre: (
    id: string,
    data: Partial<{
      name: string;
      sortOrder: number;
      isActive: boolean;
    }>,
  ) =>
    apiRequest<{ message: string; genre: GenreAdminItem }>(
      `admin/genres/${id}`,
      { method: "PATCH", body: data },
    ),

  deleteGenre: (id: string) =>
    apiRequest<{ message: string }>(`admin/genres/${id}`, {
      method: "DELETE",
    }),

  getAmbassadorApplications: async (status?: AmbassadorApplicationStatus) => {
    const query = status ? `?status=${status}` : "";
    const response = await apiRequest<{
      applications?: AmbassadorApplicationItem[];
      total?: number;
    }>(`ambassadors/admin/applications${query}`);
    return response.applications ?? [];
  },

  reviewAmbassadorApplication: (
    id: string,
    data: { status: "accepted" | "declined"; declineReason?: string },
  ) =>
    apiRequest<{ application: AmbassadorApplicationItem }>(
      `ambassadors/admin/applications/${id}`,
      { method: "PATCH", body: data },
    ),

  getAmbassadorMonthlyReports: async (
    status?: AmbassadorMonthlyReportStatus,
  ) => {
    const query = status ? `?status=${status}` : "";
    const response = await apiRequest<{
      reports?: AmbassadorMonthlyReportItem[];
    }>(`ambassadors/admin/reports${query}`);
    return response.reports ?? [];
  },

  getAmbassadorLeaderboard: async (options?: {
    scope?: AmbassadorLeaderboardScope;
    limit?: number;
    offset?: number;
    city?: string;
    institution?: string;
  }) => {
    const params = new URLSearchParams();
    if (options?.scope) params.set("scope", options.scope);
    if (options?.limit != null) params.set("limit", String(options.limit));
    if (options?.offset != null) params.set("offset", String(options.offset));
    if (options?.city) params.set("city", options.city);
    if (options?.institution) params.set("institution", options.institution);

    const query = params.size > 0 ? `?${params.toString()}` : "";
    return apiRequest<AmbassadorLeaderboardResponse>(
      `ambassadors/admin/leaderboard${query}`,
    );
  },

  getPopularitySettings: () =>
    apiRequest<{
      settings: PopularitySettings;
      presets: Record<string, { label: string; cron: string }>;
    }>("admin/popularity-settings"),

  updatePopularitySettings: (body: {
    preset?: string;
    cronExpression?: string;
    isEnabled?: boolean;
  }) =>
    apiRequest<{ settings: PopularitySettings }>("admin/popularity-settings", {
      method: "PATCH",
      body,
    }),

  triggerPopularityRefresh: () =>
    apiRequest<{ updated: number; durationMs: number }>(
      "admin/popularity-settings/trigger",
      { method: "POST" },
    ),

  getStoryDeletionRequests: (status?: StoryDeletionRequestStatus) => {
    const qs = status ? `?status=${status}` : "";
    return apiRequest<{ count: number; requests: StoryDeletionRequestItem[] }>(
      `admin/story-deletion-requests${qs}`,
    );
  },

  approveStoryDeletion: (id: string) =>
    apiRequest<{ message: string }>(
      `admin/story-deletion-requests/${id}/approve`,
      {
        method: "POST",
      },
    ),

  rejectStoryDeletion: (id: string, reason?: string) =>
    apiRequest<{ message: string; request: StoryDeletionRequestItem }>(
      `admin/story-deletion-requests/${id}/reject`,
      { method: "POST", body: reason ? { reason } : {} },
    ),

  uploadAdminImage: async (file: File, folder?: string) => {
    const compressedFile = await compressImageFile(file);
    const formData = new FormData();
    formData.append("file", compressedFile);
    const qs = folder ? `?folder=${encodeURIComponent(folder)}` : "";
    return apiRequest<{ message: string; imageUrl: string; publicId: string }>(
      `admin/upload-image${qs}`,
      { method: "POST", body: formData },
    );
  },

  updateUserAvatar: (userId: string, avatarUrl: string | null) =>
    apiRequest<{ message: string; user: AppUser }>(
      `admin/users/${userId}/avatar`,
      { method: "PATCH", body: { avatarUrl } },
    ),

  deleteUserAvatar: (userId: string) =>
    apiRequest<{ message: string; user: AppUser }>(
      `admin/users/${userId}/avatar`,
      { method: "DELETE" },
    ),

  deleteStoryImage: (storyId: string) =>
    apiRequest<{ message: string; story: AdminStory }>(
      `admin/stories/${storyId}/image`,
      { method: "DELETE" },
    ),

  getStoryAudioStudio: (storyId: string, voice?: string) => {
    const qs = voice ? `?voice=${encodeURIComponent(voice)}` : "";
    return apiRequest<{ message: string; studio: AdminStoryAudioStudio }>(
      `admin/audio/stories/${storyId}${qs}`,
    );
  },

  regenerateUnitAudio: (body: {
    storyId: string;
    chapterId?: string | null;
    episodeId?: string | null;
    voice?: string;
  }) =>
    apiRequest<{ message: string; unit: AdminAudioUnitView }>(
      "admin/audio/regenerate",
      { method: "POST", body },
    ),

  regenerateStoryAudio: (storyId: string, voice?: string) =>
    apiRequest<{
      message: string;
      studio: AdminStoryAudioStudio;
      results: Array<{
        title: string;
        chapterId: string | null;
        episodeId: string | null;
        status: string;
        errorMessage: string | null;
      }>;
    }>(`admin/audio/stories/${storyId}/regenerate`, {
      method: "POST",
      body: voice ? { voice } : {},
    }),

  regenerateAudioSegment: (body: {
    storyId: string;
    chapterId?: string | null;
    episodeId?: string | null;
    voice?: string;
    segmentOrder: number;
    text?: string;
    saveText?: boolean;
  }) =>
    apiRequest<{ message: string; unit: AdminAudioUnitView }>(
      "admin/audio/regenerate-segment",
      { method: "POST", body },
    ),

  getAudioPregenStatus: () =>
    apiRequest<{
      message: string;
      queue: {
        enabled: boolean;
        ttsConfigured: boolean;
        isTickRunning: boolean;
        defaultVoice: string;
        batchSize: number;
        maxAttempts: number;
        jobs: Record<string, number>;
        audio: Record<string, number>;
      };
      schedule: {
        jobName: string;
        cronExpression: string;
        isRunning: boolean;
        nextRun: string | null;
      };
    }>("admin/audio/pregen/status"),

  enqueueMissingAudio: (body?: { voice?: string; triggerNow?: boolean }) =>
    apiRequest<{
      message: string;
      scan: {
        scannedStories: number;
        scannedUnits: number;
        enqueued: number;
        alreadyReady: number;
        alreadyActive: number;
      };
    }>("admin/audio/pregen/enqueue-missing", {
      method: "POST",
      body: body ?? {},
    }),

  retryFailedAudioPregen: (body?: {
    includeSkipped?: boolean;
    resetAttempts?: boolean;
    triggerNow?: boolean;
  }) =>
    apiRequest<{
      message: string;
      retry: { retried: number; recoveredStale: number };
    }>("admin/audio/pregen/retry-failed", {
      method: "POST",
      body: body ?? { resetAttempts: true },
    }),

  triggerAudioPregenTick: () =>
    apiRequest<{
      message: string;
      result: {
        seeded: number;
        processed: number;
        completed: number;
        failed: number;
        skipped: number;
      };
    }>("admin/audio/pregen/trigger", { method: "POST" }),

  updateAudioPregenSchedule: (body: {
    isEnabled?: boolean;
    cronExpression?: string;
  }) =>
    apiRequest<{
      message: string;
      schedule: {
        jobName: string;
        cronExpression: string;
        isRunning: boolean;
        nextRun: string | null;
      };
    }>("admin/audio/pregen/schedule", { method: "PATCH", body }),

  getSecurityOverview: () =>
    apiRequest<{ message: string; security: AdminSecurityOverview }>(
      "admin/security/overview",
    ),

  setupAdminTotp: () =>
    apiRequest<{ message: string; secret: string; otpauthUri: string }>(
      "admin/security/2fa/totp/setup",
      { method: "POST" },
    ),

  confirmAdminTotp: (secret: string, code: string) =>
    apiRequest<{
      message: string;
      twoFactorEnabled: boolean;
      twoFactorMethod: "totp";
    }>("admin/security/2fa/totp/confirm", {
      method: "POST",
      body: { secret, code },
    }),

  updateAdminTwoFactorMethod: (
    method: "totp" | "email_otp" | "email_link" | "disabled",
  ) =>
    apiRequest<{
      message: string;
      twoFactorEnabled: boolean;
      twoFactorMethod: "totp" | "email_otp" | "email_link" | null;
    }>("admin/security/2fa/method", {
      method: "POST",
      body: { method },
    }),

  revokeAdminSession: (sessionId: string) =>
    apiRequest<{ message: string; sessionId: string }>(
      `admin/security/sessions/${sessionId}`,
      { method: "DELETE" },
    ),

  revokeOtherAdminSessions: () =>
    apiRequest<{ message: string; revokedCount: number }>(
      "admin/security/sessions/revoke-others",
      { method: "POST" },
    ),

  getMediaLibrary: (params?: {
    page?: number;
    limit?: number;
    status?: "all" | MediaAssetStatus;
    folder?: string;
    search?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params?.page) sp.set("page", String(params.page));
    if (params?.limit) sp.set("limit", String(params.limit));
    if (params?.status) sp.set("status", params.status);
    if (params?.folder) sp.set("folder", params.folder);
    if (params?.search?.trim()) sp.set("search", params.search.trim());
    const qs = sp.toString();
    return apiRequest<{ message: string; media: AdminMediaLibraryResponse }>(
      `admin/media${qs ? `?${qs}` : ""}`,
    );
  },

  syncMediaLibrary: () =>
    apiRequest<{
      message: string;
      imported: number;
      updated: number;
      total: number;
      used: number;
      unused: number;
    }>("admin/media/sync", { method: "POST" }),

  extendMediaRetention: (ids: string[], days = 30) =>
    apiRequest<{ message: string; updatedCount: number; daysAdded: number }>(
      "admin/media/extend",
      { method: "POST", body: { ids, days } },
    ),

  deleteMediaAssets: (ids: string[], force = false) =>
    apiRequest<{
      message: string;
      deletedCount: number;
      failedCount: number;
      failedIds: string[];
    }>("admin/media/delete", { method: "POST", body: { ids, force } }),

  runMediaCleanup: () =>
    apiRequest<{
      message: string;
      synced: number;
      deletedCount: number;
      failedCount: number;
    }>("admin/media/cleanup", { method: "POST" }),

  getMediaFolders: () =>
    apiRequest<{ message: string; folders: MediaFolderItem[] }>(
      "admin/media/folders",
    ),

  createMediaFolder: (body: {
    path: string;
    autoCleanup?: boolean;
    description?: string;
  }) =>
    apiRequest<{ message: string; folder: MediaFolderItem }>(
      "admin/media/folders",
      { method: "POST", body },
    ),

  updateMediaFolderPolicy: (body: {
    path: string;
    autoCleanup: boolean;
    description?: string;
  }) =>
    apiRequest<{ message: string; folder: MediaFolderItem }>(
      "admin/media/folders/policy",
      { method: "PATCH", body },
    ),

  deleteMediaFolder: (path: string) =>
    apiRequest<{ deleted: boolean; path: string }>(
      `admin/media/folders?path=${encodeURIComponent(path)}`,
      { method: "DELETE" },
    ),

  moveOrRenameMedia: (
    id: string,
    body: { targetFolder?: string; newName?: string },
  ) =>
    apiRequest<{ message: string; asset: unknown }>(`admin/media/${id}/move`, {
      method: "PATCH",
      body,
    }),

  bulkMoveMedia: (ids: string[], targetFolder: string) =>
    apiRequest<{
      message: string;
      movedCount: number;
      failedCount: number;
      targetFolder: string;
    }>("admin/media/bulk-move", {
      method: "POST",
      body: { ids, targetFolder },
    }),

  getBackups: (limit = 20) =>
    apiRequest<{ message: string } & DatabaseBackupStatusResponse>(
      `admin/backups?limit=${limit}`,
    ),

  runManualBackup: () =>
    apiRequest<{ message: string; backup: DatabaseBackupItem }>(
      "admin/backups/run",
      { method: "POST" },
    ),

  updateBackupConfig: (body: {
    useCustomUrl?: boolean;
    customUrl?: string;
    clearCustomUrl?: boolean;
    sslMode?: "default_ca" | "custom_ca" | "no_verify";
    customCaCert?: string | null;
  }) =>
    apiRequest<{ message: string } & DatabaseBackupStatusResponse>(
      "admin/backups/config",
      { method: "PATCH", body },
    ),

  sendEmail2faVerification: () =>
    apiRequest<{ message: string }>("admin/security/2fa/email/send-verification", {
      method: "POST",
    }),

  confirmEmail2faVerification: (code: string) =>
    apiRequest<{ message: string; twoFactorEmailVerified: boolean }>(
      "admin/security/2fa/email/confirm",
      { method: "POST", body: { code } },
    ),

  toggleTwoFactorMethod: (
    method: "totp" | "email_otp" | "email_link",
    enabled: boolean,
  ) =>
    apiRequest<{
      message: string;
      totpEnabled: boolean;
      emailOtpEnabled: boolean;
      emailLinkEnabled: boolean;
      twoFactorEnabled: boolean;
      twoFactorMethod: "totp" | "email_otp" | "email_link" | null;
    }>("admin/security/2fa/toggle", {
      method: "POST",
      body: { method, enabled },
    }),

  updateSessionLocation: (
    latitude: number,
    longitude: number,
    location?: string,
  ) =>
    apiRequest<{ updated: boolean; latitude?: number; longitude?: number; location?: string }>(
      "admin/security/sessions/location",
      { method: "POST", body: { latitude, longitude, location } },
    ),

  searchUsers: (q: string, limit = 20) =>
    apiRequest<{ message: string; users: AdminUserSearchItem[] }>(
      `admin/users/search?q=${encodeURIComponent(q)}&limit=${limit}`,
    ),

  updateUser: (
    userId: string,
    data: {
      firstName?: string;
      lastName?: string;
      penName?: string;
      email?: string;
      bio?: string;
      genres?: string[];
      isEmailVerified?: boolean;
      isPremium?: boolean;
      pushNotificationsEnabled?: boolean;
      loginNotificationsEnabled?: boolean;
      timeToRead?: string | null;
      timeToWrite?: string | null;
      readingReminder?: string | null;
      writingReminder?: string | null;
      timezone?: string | null;
    },
  ) =>
    apiRequest<{ message: string; user: AppUser }>(`admin/users/${userId}`, {
      method: "PATCH",
      body: data,
    }),

  getPushStatus: () =>
    apiRequest<{
      message: string;
      diagnostics?: PushDiagnostics;
      push?: PushDiagnostics;
    }>("admin/push/status"),

  sendTestPush: (userId: string) =>
    apiRequest<{
      sent: number;
      failed: number;
      errors?: string[];
      message: string;
    }>("admin/push/test", { method: "POST", body: { userId } }),

  getMailProviders: () =>
    apiRequest<{
      message: string;
      presets: Record<MailProviderType, MailProviderPreset>;
      providers: MailProviderItem[];
    }>("admin/mail-providers"),

  createMailProvider: (body: {
    name: string;
    providerType: MailProviderType;
    isEnabled?: boolean;
    isDefault?: boolean;
    isFallback?: boolean;
    fromEmail?: string;
    fromName?: string;
    smtpHost?: string;
    smtpPort?: number;
    smtpSecure?: boolean;
    smtpUser?: string;
    smtpPassword?: string;
    apiKey?: string;
  }) =>
    apiRequest<{ message: string; provider: MailProviderItem }>(
      "admin/mail-providers",
      { method: "POST", body },
    ),

  updateMailProvider: (
    id: string,
    body: Partial<{
      name: string;
      isEnabled: boolean;
      isDefault: boolean;
      isFallback: boolean;
      fromEmail: string;
      fromName: string;
      smtpHost: string;
      smtpPort: number;
      smtpSecure: boolean;
      smtpUser: string;
      smtpPassword: string;
      apiKey: string;
    }>,
  ) =>
    apiRequest<{ message: string; provider: MailProviderItem }>(
      `admin/mail-providers/${id}`,
      { method: "PATCH", body },
    ),

  deleteMailProvider: (id: string) =>
    apiRequest<{ message: string }>(`admin/mail-providers/${id}`, {
      method: "DELETE",
    }),

  testMailProvider: (id: string, toEmail: string) =>
    apiRequest<{
      ok: boolean;
      providerId: string;
      testedAt: string;
      message: string;
    }>(`admin/mail-providers/${id}/test`, {
      method: "POST",
      body: { toEmail },
    }),
};
