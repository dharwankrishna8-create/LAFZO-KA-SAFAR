import type { Timestamp } from 'firebase/firestore';

export const APP_VERSION = '1.0.0';
export const OFFICIAL_LOGO_PATH = '/assets/aistudio/WhatsApp_Image_2026-12-10_at_1.06.27_PM_37b9280f.jpeg';
export const ADMIN_EMAIL = 'dharwankrishna8@gmail.com';

// Validation constraints synchronized verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_\-]+$/,
  USERNAME_REGEX: /^[a-z0-9_]+$/,
  USERNAME_MIN: 3,
  USERNAME_MAX: 32,
  FULLNAME_MIN: 1,
  FULLNAME_MAX: 80,
  BIO_MAX: 5000,
  URL_MAX: 512,
  SOCIAL_LINK_MAX: 300,
  POST_TITLE_MAX: 200,
  POST_CONTENT_MAX: 50000,
  COMMENT_MAX: 2000,
  MEDIA_DATA_URL_MAX: 450000,
  MAX_POST_MEDIA: 6,
  REPORT_REASON_MAX: 120,
  REPORT_DETAILS_MAX: 1000,
} as const;

export type PostCategory =
  | 'Shayari'
  | 'Poetry'
  | 'Thoughts'
  | 'Quotes'
  | 'Photography'
  | 'Creative Posts'
  | 'Notices';

export const ALL_CATEGORIES: PostCategory[] = [
  'Shayari',
  'Poetry',
  'Thoughts',
  'Quotes',
  'Photography',
  'Creative Posts',
  'Notices',
];

export const CATEGORY_LABELS_HI: Record<PostCategory, string> = {
  Shayari: 'शायरी · Shayari',
  Poetry: 'कविताएँ · Poetry',
  Thoughts: 'विचार · Thoughts',
  Quotes: 'अनमोल विचार · Quotes',
  Photography: 'फोटोग्राफी · Photography',
  'Creative Posts': 'रचनात्मक पोस्ट · Creative',
  Notices: 'सूचना पट्ट · Notices',
};

export interface SocialLinks {
  instagram?: string;
  facebook?: string;
  x?: string;
  youtube?: string;
  website?: string;
  other?: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  username: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  socialLinks: SocialLinks;
  isVerified: boolean;
  status: 'active' | 'suspended';
  followersCount: number;
  followingCount: number;
  postsCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserPrivateInfo {
  email: string;
  blockedUserIds: string[];
  mutedUserIds: string[];
  profileVisibility: 'public' | 'followers';
  allowCommentsFrom: 'everyone' | 'followers';
  showFollowersList: boolean;
  updatedAt?: Timestamp;
}

export interface NoticeMeta {
  noticeType: string;
  templateId: string;
  eventDate?: string;
  location?: string;
  contact?: string;
  organizer?: string;
  aspectRatio?: '3:4' | '1:1' | '4:3';
  disclaimerShown: boolean;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  authorVerified: boolean;
  category: PostCategory;
  title: string;
  content: string;
  language: 'hi' | 'en' | 'mixed';
  mediaIds: string[];
  isDraft: boolean;
  isNotice: boolean;
  noticeMeta?: NoticeMeta;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  savesCount: number;
  isModeratedHidden: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  authorVerified: boolean;
  content: string;
  parentCommentId: string;
  likesCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type NotificationType =
  | 'follow'
  | 'like'
  | 'comment'
  | 'reply'
  | 'mention'
  | 'post'
  | 'announcement'
  | 'app_update'
  | 'admin_notice';

export interface AppNotification {
  id: string;
  recipientId: string;
  actorId: string;
  actorName: string;
  actorUsername: string;
  actorAvatar: string;
  type: NotificationType;
  title: string;
  message: string;
  postId: string;
  isRead: boolean;
  createdAt?: Timestamp;
}

export interface ReportItem {
  id: string;
  reporterId: string;
  targetType: 'post' | 'comment' | 'user' | 'notice';
  targetId: string;
  postId: string;
  reason: string;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AppConfig {
  appName: string;
  tagline: string;
  logoUrl: string;
  primaryColor: string;
  categories: string[];
  currentVersion: string;
  releaseNotes: string;
  updateRequired: boolean;
  updatedAt?: Timestamp;
}

export interface AppAnnouncement {
  id: string;
  title: string;
  body: string;
  kind: 'announcement' | 'update';
  version: string;
  active: boolean;
  publishedBy: string;
  createdAt?: Timestamp;
}

export type NoticeElementType = 'text' | 'shape' | 'badge' | 'image';

export interface NoticeElement {
  id: string;
  type: NoticeElementType;
  x: number; // 0..800 canvas coords
  y: number; // 0..1066 canvas coords
  width: number;
  height: number;
  text?: string;
  fontSize?: number;
  fontFamily?: 'sans' | 'serif' | 'mono';
  fontWeight?: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  textDecoration?: 'none' | 'underline';
  textAlign?: 'left' | 'center' | 'right';
  color?: string;
  bgColor?: string;
  borderColor?: string;
  borderRadius?: number;
  shapeKind?: 'rect' | 'circle' | 'divider' | 'frame';
  imageSrc?: string;
  opacity?: number;
}

export interface NoticeDesign {
  id?: string;
  templateId: string;
  noticeType: string;
  aspectRatio: '3:4' | '1:1' | '4:3';
  bgColor: string;
  bgGradientTo?: string;
  borderColor: string;
  borderWidth: number;
  elements: NoticeElement[];
  eventDate: string;
  location: string;
  contact: string;
  organizer: string;
}

export type NavTab = 'home' | 'following' | 'write' | 'notice' | 'profile' | 'notifications' | 'search' | 'settings' | 'admin';
