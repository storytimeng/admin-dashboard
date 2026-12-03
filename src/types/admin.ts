export type AdminRole =
  | "super_admin"
  | "admin"
  | "content_moderator"
  | "support"
  | "marketing"
  | "developer"
  | "designer"
  | "finance";

export type AdminTwoFactorMethod = "totp" | "email_otp" | "email_link";

export interface AdminUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: AdminRole;
  isSuspended: boolean;
  twoFactorEnabled?: boolean;
  twoFactorMethod?: AdminTwoFactorMethod | null;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminTwoFactorChallenge {
  requiresTwoFactor: true;
  method: AdminTwoFactorMethod;
  enabledMethods?: AdminTwoFactorMethod[];
  hasTotp: boolean;
  challengeToken: string;
  email: string;
  message?: string;
}

export interface AdminAuthSessionResponse {
  requiresTwoFactor?: false;
  message: string;
  access_token: string;
  refresh_token?: string;
  sessionId?: string;
  admin: AdminUser;
}

export type AdminLoginResponse = AdminTwoFactorChallenge | AdminAuthSessionResponse;

export interface AdminSessionItem {
  id: string;
  deviceType: string;
  browser: string;
  os: string;
  deviceName: string;
  ipAddress: string | null;
  location: string | null;
  latitude?: number | null;
  longitude?: number | null;
  googleMapsUrl?: string | null;
  isActive: boolean;
  isCurrent: boolean;
  lastLoginAt: string;
  lastActiveAt: string;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface AdminSecurityOverview {
  twoFactorEnabled: boolean;
  twoFactorMethod: AdminTwoFactorMethod | null;
  totpEnabled: boolean;
  emailOtpEnabled: boolean;
  emailLinkEnabled: boolean;
  twoFactorEmailVerified: boolean;
  hasTotpConfigured: boolean;
  activeSessionCount: number;
  currentSessionId: string | null;
  sessions: AdminSessionItem[];
}

export type MailProviderType =
  | "zepto"
  | "google_smtp"
  | "resend"
  | "sendgrid"
  | "mailgun"
  | "brevo"
  | "postmark"
  | "custom_smtp";

export interface MailProviderPreset {
  label: string;
  mode: "smtp" | "api";
  defaultHost?: string;
  defaultPort?: number;
  defaultSecure?: boolean;
  hint: string;
}

export interface MailProviderItem {
  id: string;
  name: string;
  providerType: MailProviderType;
  isEnabled: boolean;
  isDefault: boolean;
  isFallback: boolean;
  fromEmail: string | null;
  fromName: string | null;
  smtpHost: string | null;
  smtpPort: number | null;
  smtpSecure: boolean;
  smtpUser: string | null;
  hasPassword: boolean;
  hasApiKey: boolean;
  lastTestedAt: string | null;
  lastTestStatus: "success" | "failed" | null;
  lastTestError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PushDiagnostics {
  vapidConfiguredFromEnv: boolean;
  ephemeralKeysInUse: boolean;
  publicKeyPreview: string | null;
  subject: string;
  totalSubscriptions: number;
  activeSubscriptions: number;
}

export interface AdminUserSearchItem {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  penName?: string | null;
  avatar?: string | null;
  profilePicture?: string | null;
  isSuspended?: boolean;
}

export type MediaAssetStatus = "used" | "unused" | "expiring_soon" | "protected";

export interface MediaFolderItem {
  id: string | null;
  path: string;
  autoCleanup: boolean;
  description: string | null;
  assetCount: number;
  totalBytes: number;
  unusedCount?: number;
}

export interface MediaUsageRef {
  type:
    | "story_cover"
    | "story_content"
    | "chapter_content"
    | "episode_content"
    | "user_avatar";
  id: string;
  label: string;
  href: string;
}

export interface AdminMediaItem {
  id: string;
  publicId: string;
  url: string;
  folder: string;
  format: string | null;
  bytes: number | null;
  width: number | null;
  height: number | null;
  uploadedByUserId: string | null;
  uploadedByAdminId: string | null;
  uploadedByLabel: string | null;
  createdAt: string;
  firstUnusedAt: string | null;
  scheduledDeleteAt: string | null;
  extendedUntil: string | null;
  daysLeft: number | null;
  isUsed: boolean;
  isProtected?: boolean;
  autoCleanup?: boolean;
  status: MediaAssetStatus;
  usages: MediaUsageRef[];
}

export interface AdminMediaLibraryResponse {
  summary: {
    totalAssets: number;
    totalBytes: number;
    usedCount: number;
    unusedCount: number;
    protectedCount?: number;
    expiringSoonCount: number;
    reclaimableBytes: number;
  };
  folders: string[];
  folderMeta?: MediaFolderItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  items: AdminMediaItem[];
}

export interface AppUserStats {
  storiesWritten: number;
  episodesWritten: number;
  chaptersWritten: number;
  storiesRead: number;
  likesReceived: number;
  commentsReceived: number;
  readsOnStories: number;
}

export interface AppUser {
  id: string;
  email: string;
  penName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  avatar?: string | null;
  profilePicture?: string | null;
  isSuspended?: boolean;
  isPremium?: boolean;
  isEmailVerified?: boolean;
  deletedAt?: string | null;
  deletionRequestedAt?: string | null;
  deletionScheduledAt?: string | null;
  deletionRequestStatus?: "pending" | "approved" | "revoked" | null;
  lastActiveAt?: string | null;
  createdAt?: string;
  genres?: string[] | null;
  badges?: string[] | null;
  certificates?: string[] | null;
  badgesCount?: number;
  certificatesCount?: number;
  readerLevel?: string | null;
  writerLevel?: string | null;
  stats?: AppUserStats;
}

export interface AdminUserAchievement {
  id: string;
  milestone: number | null;
  title: string;
  imageUrl: string | null;
}

export interface AdminUserDetail {
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    penName?: string | null;
    avatar?: string | null;
    profilePicture?: string | null;
    bio?: string | null;
    genres?: string[];
    dateOfBirth?: string;
    timeToRead?: string | null;
    timeToWrite?: string | null;
    reminder?: string | null;
    isEmailVerified?: boolean;
    emailVerifiedAt?: string | null;
    isSuspended?: boolean;
    suspendedAt?: string | null;
    deletedAt?: string | null;
    isPremium?: boolean;
    premiumExpiresAt?: string | null;
    preferredCurrency?: string;
    lastLoginAt?: string | null;
    lastActiveAt?: string | null;
    createdAt?: string;
  };
  reading: {
    storiesRead: number;
    nextReaderMilestone: number | null;
    level: number;
    levelTitle: string | null;
    progress: {
      totalStoriesInProgress: number;
      completedStories: number;
      totalReadingTimeSeconds: number;
      totalReadingTimeMinutes: number;
      totalReadingTimeHours: number;
    };
    recentHistory: Array<{
      id: string;
      readAt: string;
      story: {
        id: string;
        title: string;
        imageUrl?: string | null;
        storyStatus?: string;
        authorPenName?: string | null;
      } | null;
    }>;
    totalHistory: number;
  };
  writing: {
    storiesWritten: number;
    draftsCount: number;
    publishedStories: number;
    episodesWritten: number;
    chaptersWritten: number;
    nextWriterMilestone: number | null;
    level: number;
    levelTitle: string | null;
    recentStories: Array<{
      id: string;
      title: string;
      storyStatus: string;
      likeCount: number;
      commentCount: number;
      popularityScore: number;
      createdAt: string;
      updatedAt: string;
    }>;
  };
  engagement: {
    likesReceived: number;
    commentsReceived: number;
    readsOnStories: number;
  };
  achievements: {
    badges: AdminUserAchievement[];
    certificates: AdminUserAchievement[];
    badgesCount: number;
    certificatesCount: number;
    readerMilestones: number[];
    authorMilestones: number[];
  };
}

export interface AdminStory {
  id: string;
  title: string;
  description?: string | null;
  content?: string | null;
  storyStatus?: string | null;
  genres?: string[] | null;
  imageUrl?: string | null;
  anonymous?: boolean;
  onlyOnStorytime?: boolean;
  isSuspended?: boolean;
  likeCount?: number;
  commentCount?: number;
  viewCount?: number;
  language?: string | null;
  trigger?: boolean;
  copyright?: boolean;
  chapter?: boolean;
  /** True when story uses episodic structure */
  episodesEnabled?: boolean;
  collaborate?: string[] | null;
  author?: {
    id?: string | null;
    penName?: string | null;
    email?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    avatar?: string | null;
  profilePicture?: string | null;
  } | null;
  authorId?: string;
  createdAt?: string;
  updatedAt?: string;
  suspendedAt?: string | null;
}

export interface AdminStoryDetail extends AdminStory {
  /** Populated on GET /stories/:id when story.chapter is true */
  chapters?: Array<{
    id: string;
    chapterNumber: number;
    createdAt?: string;
    updatedAt?: string;
  }>;
  /** Populated on GET /stories/:id when story uses episodes */
  episodes?: Array<{
    id: string;
    episodeNumber: number;
    createdAt?: string;
    updatedAt?: string;
  }>;
}

export interface StoryChapterDetail {
  id: string;
  title: string;
  content: string;
  chapterNumber: number;
  storyId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StoryEpisodeDetail {
  id: string;
  title: string;
  content: string;
  episodeNumber: number;
  storyId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StoryCommentDetail {
  id: string;
  content: string;
  storyId?: string;
  userId?: string;
  createdAt?: string;
  user?: {
    id?: string;
    penName?: string | null;
    email?: string | null;
  };
  replies?: StoryCommentDetail[];
}

export interface AdminEpisode {
  id: string;
  title: string;
  content?: string | null;
  storyId?: string;
  storyTitle?: string;
  episodeNumber?: number;
  createdAt?: string;
  updatedAt?: string;
  story?: { id: string; title: string };
  comments?: StoryCommentDetail[];
}

export interface AdminChapter {
  id: string;
  title: string;
  content?: string | null;
  storyId?: string;
  storyTitle?: string;
  chapterNumber?: number;
  createdAt?: string;
  updatedAt?: string;
  story?: { id: string; title: string };
  comments?: StoryCommentDetail[];
}

export type AdminCommentType = "story" | "episode" | "chapter";

export interface AdminComment {
  id: string;
  content: string;
  type?: AdminCommentType;
  createdAt?: string;
  updatedAt?: string;
  storyTitle?: string;
  storyId?: string;
  episodeId?: string;
  episodeTitle?: string;
  chapterId?: string;
  chapterTitle?: string;
  userId?: string;
  user?: {
    id?: string;
    penName?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
  };
  story?: { id: string; title: string };
  replies?: AdminComment[];
}

export interface ReportsOverview {
  users: {
    total: number;
    active: number;
    suspended: number;
    deleted: number;
  };
  stories: {
    total: number;
    suspended: number;
    active: number;
  };
  content: {
    episodes: number;
    chapters: number;
  };
  comments: {
    total: number;
    story: number;
    episode: number;
    chapter: number;
  };
  generatedAt: string;
}

export interface SubscriptionOverview {
  totalPayments: number;
  successfulPayments: number;
  pendingPayments: number;
  activeSubscriptions: number;
  premiumUsers: number;
  revenueByCurrency: Array<{
    currency: string;
    totalMinor: number;
    formatted: string;
  }>;
}

export interface GoogleAnalyticsOverview {
  configured: boolean;
  propertyId: string;
  measurementIdHint: string;
  consoleUrl: string;
  days: number;
  generatedAt: string;
  realtime?: {
    activeUsers: number;
  };
  summary: {
    activeUsers: number;
    sessions: number;
    screenPageViews: number;
    engagementRate: number;
    bounceRate: number;
    averageSessionDurationSeconds: number;
  };
  daily: Array<{
    date: string;
    activeUsers: number;
    screenPageViews: number;
  }>;
  topPages: Array<{ path: string; title: string; views: number }>;
  trafficSources: Array<{ source: string; medium: string; sessions: number }>;
  devices: Array<{ category: string; activeUsers: number }>;
  countries: Array<{ country: string; activeUsers: number }>;
}

export interface DashboardAnalytics {
  generatedAt: string;
  trendDays: number;
  summary: {
    users: {
      total: number;
      active: number;
      suspended: number;
      deleted: number;
      verified: number;
      premium: number;
      newLast7Days: number;
      newLast30Days: number;
      activeLast7Days: number;
    };
    stories: {
      total: number;
      active: number;
      suspended: number;
      complete: number;
      ongoing: number;
      drafts: number;
      exclusive: number;
      anonymous: number;
      triggerContent: number;
      newLast7Days: number;
      newLast30Days: number;
    };
    engagement: {
      totalReads: number;
      readsLast7Days: number;
      readsLast30Days: number;
      totalLikes: number;
      totalComments: number;
      storyComments: number;
      episodeComments: number;
      chapterComments: number;
      chapters: number;
      episodes: number;
      notifications: number;
    };
    subscriptions: {
      totalPayments: number;
      successfulPayments: number;
      pendingPayments: number;
      failedPayments: number;
      activeSubscriptions: number;
      expiredSubscriptions: number;
      cancelledSubscriptions: number;
      pendingSubscriptions: number;
      premiumUsers: number;
      premiumConversionRate: number;
      paymentSuccessRate: number;
      revenueByCurrency: Array<{
        currency: string;
        totalMinor: number;
        formatted: string;
      }>;
      revenueLast30Days: Array<{
        currency: string;
        totalMinor: number;
        formatted: string;
      }>;
    };
    derived: {
      avgReadsPerStory: number;
      commentsPerStory: number;
      likesPerStory: number;
    };
  };
  storyStatusBreakdown: Array<{ status: string; count: number }>;
  contentFormat: {
    chapterStories: number;
    episodeStories: number;
    standalone: number;
  };
  genreBreakdown: Array<{ genre: string; count: number }>;
  trends: {
    userSignups: Array<{ date: string; count: number }>;
    reads: Array<{ date: string; count: number }>;
    audioListens: Array<{ date: string; count: number }>;
    revenue: Array<{
      date: string;
      currency: string;
      amountMinor: number;
      formatted: string;
    }>;
  };
  audio: {
    summary: {
      totalListens: number;
      listensLast7Days: number;
      listensLast30Days: number;
      uniqueListeners: number;
      uniqueListenersLast30Days: number;
      totalMinutes: number;
      completedListens: number;
      completionRate: number;
      cachedNarrations: number;
    };
    contentBreakdown: Array<{ contentType: string; count: number }>;
    topStories: Array<{
      id: string;
      title: string;
      authorPenName: string | null;
      listens: number;
      completedListens: number;
      totalMinutes: number;
      chapterListens: number;
      episodeListens: number;
    }>;
  };
  topStories: Array<{
    id: string;
    title: string;
    storyStatus: string;
    authorPenName: string | null;
    reads: number;
    likes: number;
    comments: number;
    popularityScore: number | null;
  }>;
  topAuthors: Array<{
    authorId: string;
    penName: string | null;
    email: string;
    storyCount: number;
    totalReads: number;
  }>;
  recentUsers: Array<{
    id: string;
    email: string;
    penName: string | null;
    isPremium: boolean;
    createdAt: string;
  }>;
  recentStories: Array<{
    id: string;
    title: string;
    storyStatus: string;
    authorPenName: string | null;
    isSuspended: boolean;
    createdAt: string;
  }>;
  alerts: Array<{
    type: "warning" | "info" | "danger";
    label: string;
    count: number;
  }>;
}

export type NarrationInventoryStatus =
  | "ready"
  | "pending"
  | "failed"
  | "queued"
  | "missing";

export type AdminAudioSegmentStatus =
  | "ready"
  | "stale"
  | "pending"
  | "missing"
  | "failed";

export interface AdminTtsVoice {
  id: string;
  name: string;
  gender: "female" | "male";
  locale: string;
}

export interface AdminAudioSegmentView {
  order: number;
  text: string;
  url: string | null;
  durationSeconds: number;
  status: AdminAudioSegmentStatus;
  errorMessage: string | null;
  updatedAt: string | null;
}

export interface AdminAudioUnitView {
  unitType: "story" | "chapter" | "episode";
  storyId: string;
  chapterId: string | null;
  episodeId: string | null;
  title: string;
  orderNumber: number;
  htmlContent: string;
  plainText: string;
  contentHash: string;
  audioStatus: "pending" | "ready" | "failed" | "missing";
  pregenStatus: string | null;
  totalDurationSeconds: number;
  errorMessage: string | null;
  updatedAt: string | null;
  expectedSegmentCount: number;
  readySegmentCount: number;
  staleSegmentCount: number;
  missingSegmentCount: number;
  failedSegmentCount: number;
  segments: AdminAudioSegmentView[];
}

export interface AdminStoryAudioStudio {
  storyId: string;
  title: string;
  storyStatus: string;
  type: "chapters" | "episodes" | "standalone";
  voice: string;
  ttsConfigured: boolean;
  availableVoices: AdminTtsVoice[];
  units: AdminAudioUnitView[];
}

export interface AudioInventory {
  generatedAt: string;
  voice: string;
  summary: {
    listenableStories: number;
    readyStories: number;
    pendingStories: number;
    failedStories: number;
    queuedStories: number;
    missingStories: number;
    coveragePercent: number;
    totalAudioRecords: number;
    readyWithCloudinaryUrls: number;
    totalMp3Segments: number;
    readyEpisodeAudio: number;
    readyChapterAudio: number;
  };
  pregen: {
    totalJobs: number;
    queued: number;
    processing: number;
    completed: number;
    failed: number;
    skipped: number;
  };
  statusBreakdown: Record<NarrationInventoryStatus, number>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  items: Array<{
    storyId: string;
    title: string;
    storyStatus: string;
    authorPenName: string | null;
    narrationStatus: NarrationInventoryStatus;
    segmentCount: number;
    totalDurationSeconds: number | null;
    audioUpdatedAt: string | null;
    pregenStatus: string | null;
    pregenUpdatedAt: string | null;
  }>;
}

export interface PaymentRecord {
  id: string;
  reference: string;
  status: string;
  amount: number;
  currency: string;
  formattedAmount: string;
  channel?: string;
  paidAt?: string | null;
  userId?: string;
  userEmail?: string;
  planCode?: string;
  planName?: string;
}

export interface SubscriptionRecord {
  id: string;
  userId: string;
  userEmail?: string;
  planCode?: string;
  planName?: string;
  status: string;
  currency?: string;
  amountPaid?: number;
  startsAt?: string;
  expiresAt?: string;
  createdAt?: string;
  autoRenew?: boolean;
  cardLast4?: string | null;
  hasPaymentMethod?: boolean;
}

export interface SubscriptionPlanOption {
  id: string;
  code: string;
  name: string;
  durationDays: number;
  amount: number;
  currency: string;
  formattedPrice: string;
  isPopular: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  order?: number;
  isActive?: boolean;
}

export interface SupportItem {
  id: string;
  email: string;
  phone?: string | null;
  facebook?: string | null;
  instagram?: string | null;
  twitter?: string | null;
  linkedin?: string | null;
  youtube?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type AmbassadorApplicationStatus = "pending" | "accepted" | "declined";
export type AmbassadorType = "campus" | "community";

export interface AmbassadorApplicationItem {
  id: string;
  applicationReference?: string;
  userId: string;
  type: AmbassadorType;
  status: AmbassadorApplicationStatus;
  fullName: string;
  email: string;
  phone?: string;
  instagram?: string;
  twitter?: string;
  tiktok?: string;
  linkedin?: string;
  city: string;
  country: string;
  institution?: string;
  profileTypes?: string[];
  otherProfileType?: string;
  whyJoin: string;
  promotionMethods?: string[];
  otherPromotionDetail?: string;
  partOfOrganizedCommunity?: boolean;
  storytimeRole?: string;
  conflictHandling?: string;
  agreedToResponsibility?: boolean;
  agreedToIntegrity?: boolean;
  agreedToMonthlyReports?: boolean;
  agreedToPerformanceReview?: boolean;
  readingExperience: string;
  writingExperience?: string;
  favoriteGenres: string[];
  communityDescription: string;
  estimatedReach: number;
  hasLedCommunityBefore: boolean;
  communityPlatforms: string[];
  weeklyHoursCommitment: number;
  declineReason?: string;
  canReapply?: boolean;
  reapplyDaysRemaining?: number;
  reviewDeadline?: string;
  reviewedAt?: string;
  daysRemaining?: number;
  createdAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    avatar?: string;
  } | null;
}

export type AmbassadorMonthlyReportStatus =
  | "inactive"
  | "draft"
  | "submitted"
  | "processing"
  | "completed";

export interface AmbassadorMonthlyReportItem {
  id: string;
  year: number;
  month: number;
  monthLabel: string;
  status: AmbassadorMonthlyReportStatus;
  newReferrals: number;
  referralStoriesPublished: number;
  activitiesDescription?: string | null;
  programFeedback?: string | null;
  eventsHosted: number;
  submittedAt?: string | null;
  processedAt?: string | null;
  ambassador?: {
    id: string;
    type: AmbassadorType;
    referralCode: string;
  } | null;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    penName?: string | null;
    email: string;
  } | null;
}

export type AmbassadorLeaderboardScope = "campus" | "city" | "global";
export type AmbassadorTier = "bronze" | "silver" | "gold" | "platinum";

export interface AmbassadorLeaderboardItem {
  rank: number;
  ambassadorId: string;
  type: AmbassadorType;
  totalScore: number;
  tier: AmbassadorTier;
  awarenessScore: number;
  readingScore: number;
  writingScore: number;
  communityScore: number;
  consistencyScore: number;
  affiliation: string;
  referralCode: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    penName?: string | null;
    avatar?: string | null;
  profilePicture?: string | null;
  } | null;
}

export interface AmbassadorLeaderboardResponse {
  leaderboard: AmbassadorLeaderboardItem[];
  scope: AmbassadorLeaderboardScope;
  total: number;
  hasMore: boolean;
  nextResetDate: string;
  limit: number;
  offset: number;
}

export interface GenreAdminItem {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  storyCount: number;
  userCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export type PolicyType = "terms" | "privacy";
export type LegacyPolicyType = "cookie" | "other";
export type TermsFormType = PolicyType | LegacyPolicyType;

export function isSupportedPolicyType(
  type: string | undefined,
): type is PolicyType {
  return type === "terms" || type === "privacy";
}

export function isLegacyPolicyType(
  type: string | undefined,
): type is LegacyPolicyType {
  return type === "cookie" || type === "other";
}

export const POLICY_TYPE_LABELS: Record<TermsFormType, string> = {
  terms: "Terms of Service",
  privacy: "Privacy Policy",
  cookie: "Cookie Policy (legacy)",
  other: "Other (legacy)",
};

export interface TermsItem {
  id: string;
  title: string;
  content: string;
  type?: TermsFormType;
  version?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface EmailTemplate {
  slug: string;
  name?: string;
  subject: string;
  bodyHtml: string;
  bodyText?: string;
  isActive?: boolean;
  category?: string;
  triggerDescription?: string;
  variableHints?: string[];
  updatedAt?: string;
}

export interface EmailTemplateSummary {
  slug: string;
  name?: string;
  category?: string;
  isActive?: boolean;
  triggerDescription?: string;
  variableHints?: string[];
  updatedAt?: string;
}

export interface PaymentAuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId?: string;
  userId?: string;
  actor?: string;
  payload?: Record<string, unknown>;
  createdAt: string;
}

export interface EmailDeliveryLog {
  id: string;
  templateSlug?: string;
  recipientEmail?: string;
  status?: string;
  errorMessage?: string | null;
  createdAt: string;
}

export type StoryDeletionRequestStatus = "pending" | "approved" | "rejected" | "cancelled";

export interface StoryDeletionRequestItem {
  id: string;
  storyId: string;
  userId: string;
  reason: string | null;
  status: StoryDeletionRequestStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  requestedAt: string;
  story?: {
    id: string;
    title: string;
    storyStatus?: string | null;
    author?: { penName?: string | null; email?: string | null } | null;
  } | null;
  user?: {
    id: string;
    penName?: string | null;
    email?: string | null;
    firstName?: string | null;
    lastName?: string | null;
  } | null;
}

export interface DatabaseBackupItem {
  id: string;
  status: "running" | "success" | "failed";
  triggeredBy: string;
  targetHost: string | null;
  tablesBackedUp: number;
  rowsBackedUp: number;
  durationMs: number | null;
  errorMessage: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export type BackupSslMode = "default_ca" | "custom_ca" | "no_verify";

export interface DatabaseBackupConfigInfo {
  useCustomUrl: boolean;
  hasCustomUrl: boolean;
  maskedCustomUrl: string | null;
  envConfigured: boolean;
  envMaskedUrl: string | null;
  sslMode: BackupSslMode;
  customCaCert: string;
  hasCustomCert: boolean;
  hasDefaultCaFile: boolean;
  updatedBy: string | null;
  updatedAt: string | null;
}

export interface DatabaseBackupStatusResponse {
  configured: boolean;
  targetHost: string | null;
  schedule: string;
  isRunning: boolean;
  lastBackup: DatabaseBackupItem | null;
  history: DatabaseBackupItem[];
  config?: DatabaseBackupConfigInfo;
}

export interface PopularitySettings {
  id: number;
  cronExpression: string;
  scheduleLabel: string;
  isEnabled: boolean;
  lastRunAt: string | null;
  lastRunDurationMs: number | null;
  lastRunStoriesUpdated: number | null;
  updatedAt: string;
}
