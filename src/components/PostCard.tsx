import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Copy,
  Edit3,
  EyeOff,
  Flag,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  MoreHorizontal,
  Share2,
  ShieldAlert,
  Trash2,
  UserPlus,
  UserCheck,
  X,
} from 'lucide-react';
import {
  checkPostLiked,
  deletePostById,
  submitReport,
  toggleFollowUser,
  toggleLikePost,
  toggleSavePost,
  updateUserPrivacySettings,
  fetchUserProfile,
} from '../lib/firestoreApi';
import { useApp } from '../context/AppContext';
import type { Post } from '../types/app';
import { MediaImage, UserAvatar, VerifiedBadge } from './CommonUI';

interface Props {
  post: Post;
  onOpenShare: (post: Post) => void;
  onOpenComments: (post: Post) => void;
  onDeleted?: (postId: string) => void;
  onPostUpdated?: (post: Post) => void;
}

export const PostCard: React.FC<Props> = ({
  post,
  onOpenShare,
  onOpenComments,
  onDeleted,
  onPostUpdated,
}) => {
  const {
    profile,
    privateInfo,
    isAdmin,
    savedPostIds,
    setSavedPostIds,
    followingIds,
    setFollowingIds,
    setAuthModalOpen,
    openUserProfile,
    openEditorWithPost,
    refreshProfile,
    showToast,
  } = useApp();

  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likesCount);
  const [savesCount, setSavesCount] = useState(post.savesCount);
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Inappropriate or offensive content');
  const [reportDetails, setReportDetails] = useState('');

  const isSaved = savedPostIds.includes(post.id);
  const isFollowing = followingIds.includes(post.authorId);
  const isOwn = profile?.uid === post.authorId;

  useEffect(() => {
    setLikesCount(post.likesCount);
    setSavesCount(post.savesCount);
  }, [post.likesCount, post.savesCount]);

  useEffect(() => {
    if (profile) {
      checkPostLiked(post.id, profile.uid).then(setLiked);
    } else {
      setLiked(false);
    }
  }, [post.id, profile]);

  const timeLabel = post.createdAt?.toDate
    ? post.createdAt.toDate().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Just now';

  const isLongText = post.content.length > 420 || post.content.split('\n').length > 9;
  const displayedContent =
    expanded || !isLongText
      ? post.content
      : `${post.content.split('\n').slice(0, 8).join('\n').slice(0, 400)}...`;

  const handleLike = async () => {
    if (!profile) {
      setAuthModalOpen(true);
      return;
    }
    const prev = liked;
    setLiked(!prev);
    setLikesCount((c) => c + (prev ? -1 : 1));
    try {
      await toggleLikePost(post, profile, prev);
      onPostUpdated?.({ ...post, likesCount: likesCount + (prev ? -1 : 1) });
    } catch {
      setLiked(prev);
      setLikesCount((c) => c + (prev ? 1 : -1));
      showToast('Could not update like.', 'error');
    }
  };

  const handleSave = async () => {
    if (!profile) {
      setAuthModalOpen(true);
      return;
    }
    const prev = isSaved;
    setSavedPostIds((ids) => (prev ? ids.filter((id) => id !== post.id) : [...ids, post.id]));
    setSavesCount((c) => c + (prev ? -1 : 1));
    try {
      await toggleSavePost(post, profile.uid, prev);
      showToast(prev ? 'Removed from Saved Posts.' : 'Saved privately to your collection.', 'success');
    } catch {
      setSavedPostIds((ids) => (prev ? [...ids, post.id] : ids.filter((id) => id !== post.id)));
      setSavesCount((c) => c + (prev ? 1 : -1));
      showToast('Could not save post.', 'error');
    }
  };

  const handleFollow = async () => {
    if (!profile) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const targetUser = await fetchUserProfile(post.authorId);
      if (!targetUser) return;
      const next = await toggleFollowUser(profile, targetUser, isFollowing);
      setFollowingIds((ids) =>
        next ? [...ids, post.authorId] : ids.filter((id) => id !== post.authorId)
      );
      showToast(next ? `Following ${post.authorName}` : `Unfollowed ${post.authorName}`, 'info');
    } catch {
      showToast('Could not update follow status.', 'error');
    }
  };

  const handleCopyText = async () => {
    const caption = `${post.title ? post.title + '\n\n' : ''}${post.content}\n\n— ${post.authorName} (@${post.authorUsername})\nलफ़्ज़ों का सफ़र`;
    try {
      await navigator.clipboard.writeText(caption);
      showToast('Copied text for sharing!', 'success');
    } catch {
      showToast('Unable to copy text.', 'error');
    }
  };

  const handleDelete = async () => {
    setMenuOpen(false);
    try {
      await deletePostById(post);
      onDeleted?.(post.id);
      showToast('Post deleted.', 'info');
    } catch {
      showToast('Could not delete post.', 'error');
    }
  };

  const handleMuteOrBlock = async (kind: 'mute' | 'block') => {
    setMenuOpen(false);
    if (!profile || !privateInfo) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const updated = {
        ...privateInfo,
        mutedUserIds:
          kind === 'mute' && !privateInfo.mutedUserIds.includes(post.authorId)
            ? [...privateInfo.mutedUserIds, post.authorId]
            : privateInfo.mutedUserIds,
        blockedUserIds:
          kind === 'block' && !privateInfo.blockedUserIds.includes(post.authorId)
            ? [...privateInfo.blockedUserIds, post.authorId]
            : privateInfo.blockedUserIds,
      };
      await updateUserPrivacySettings(profile.uid, updated);
      await refreshProfile();
      showToast(
        kind === 'block'
          ? `Blocked @${post.authorUsername}.`
          : `Muted @${post.authorUsername}.`,
        'info'
      );
    } catch {
      showToast('Could not update safety settings.', 'error');
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await submitReport(profile.uid, {
        targetType: post.isNotice ? 'notice' : 'post',
        targetId: post.id,
        postId: post.id,
        reason: reportReason,
        details: reportDetails,
      });
      setReportOpen(false);
      setReportDetails('');
      showToast('Report submitted. Thank you for keeping Lafzon Ka Safar safe.', 'success');
    } catch {
      showToast('Could not submit report.', 'error');
    }
  };

  return (
    <article className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100/80 dark:border-blue-900/50 p-5 sm:p-6 shadow-xs transition-colors">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => openUserProfile(post.authorId)}
            className="shrink-0 focus-visible:outline-2 focus-visible:outline-[#0A3EC2] rounded-full"
          >
            <UserAvatar src={post.authorAvatar} name={post.authorName} size="md" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => openUserProfile(post.authorId)}
                className="font-semibold text-sm sm:text-[15px] text-[#0C1B3A] dark:text-white truncate hover:text-[#0A3EC2] dark:hover:text-blue-300"
              >
                {post.authorName}
              </button>
              {post.authorVerified && <VerifiedBadge size="sm" />}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span>@{post.authorUsername}</span>
              <span aria-hidden="true">·</span>
              <span>{post.category}</span>
              <span aria-hidden="true">·</span>
              <span>{timeLabel}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isOwn && (
            <button
              onClick={handleFollow}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                isFollowing
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-[#0A3EC2] dark:text-blue-300'
                  : 'bg-[#0A3EC2] text-white hover:bg-[#08329E]'
              }`}
            >
              {isFollowing ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
              {isFollowing ? 'Following' : 'Follow'}
            </button>
          )}

          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Post options"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-1 w-48 rounded-xl bg-white dark:bg-[#132449] border border-blue-100 dark:border-blue-800 shadow-lg py-1.5 z-20 text-xs">
                {isOwn && (
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      openEditorWithPost(post);
                    }}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-900/40"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Writing
                  </button>
                )}
                {(isOwn || isAdmin) && (
                  <button
                    onClick={handleDelete}
                    className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete Post
                  </button>
                )}
                {!isOwn && (
                  <>
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        setReportOpen(true);
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                    >
                      <Flag className="w-3.5 h-3.5" /> Report Content
                    </button>
                    <button
                      onClick={() => handleMuteOrBlock('mute')}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <EyeOff className="w-3.5 h-3.5" /> Mute Author
                    </button>
                    <button
                      onClick={() => handleMuteOrBlock('block')}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" /> Block Author
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Literary Title */}
      {post.title && (
        <h3 className="mt-4 text-lg font-bold text-[#0C1B3A] dark:text-white font-literary">
          {post.title}
        </h3>
      )}

      {/* Literary Content (preserving writer line breaks & paragraphs) */}
      {post.content && (
        <div className="mt-2.5">
          <p className="text-[15.5px] sm:text-base text-slate-800 dark:text-slate-100 whitespace-pre-wrap leading-relaxed font-literary">
            {displayedContent}
          </p>
          {isLongText && (
            <button
              onClick={() => setExpanded((e) => !e)}
              className="mt-2 text-xs font-semibold text-[#0A3EC2] dark:text-blue-400 hover:underline"
            >
              {expanded ? 'Show less' : 'Read full piece'}
            </button>
          )}
        </div>
      )}

      {/* Community Notice Identification */}
      {post.isNotice && (
        <div className="mt-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900 px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
          <span>
            User-Created Community Notice ({post.noticeMeta?.noticeType || 'Announcement'}) · Not an official institutional order
          </span>
          {post.noticeMeta?.eventDate && (
            <span className="font-medium text-[#0A3EC2] dark:text-blue-300">
              {post.noticeMeta.eventDate}
            </span>
          )}
        </div>
      )}

      {/* Uploaded Photos / Notice Card Image */}
      {post.mediaIds.length > 0 && (
        <div
          className={`mt-4 grid gap-2 ${
            post.mediaIds.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {post.mediaIds.map((ref, idx) => (
            <button
              key={ref + idx}
              onClick={() => setLightboxIdx(idx)}
              className="overflow-hidden rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#081226] block w-full text-left"
            >
              <MediaImage
                src={ref}
                alt={post.title || `Post visual ${idx + 1}`}
                className={`w-full ${
                  post.isNotice ? 'max-h-[520px] object-contain mx-auto' : 'max-h-[420px] object-cover'
                }`}
              />
            </button>
          ))}
        </div>
      )}

      {/* Action Bar */}
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1 flex-wrap">
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={handleLike}
            className={`min-h-[40px] px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
              liked
                ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/40'
                : 'text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/40'
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
            <span className="tabular-nums">{likesCount}</span>
          </button>

          <button
            onClick={() => onOpenComments(post)}
            className="min-h-[40px] px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="tabular-nums">{post.commentsCount}</span>
          </button>

          <button
            onClick={() => onOpenShare(post)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A3EC2] dark:text-blue-300 bg-blue-50/70 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
          >
            <ImageIcon className="w-4 h-4" />
            <span>Share Card</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleCopyText}
            title="Copy text caption"
            className="min-h-[40px] px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Copy className="w-4 h-4" />
            <span className="hidden sm:inline">Copy</span>
          </button>

          <button
            onClick={() => onOpenShare(post)}
            title="Share"
            className="min-h-[40px] px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Share2 className="w-4 h-4" />
          </button>

          <button
            onClick={handleSave}
            title={isSaved ? 'Remove bookmark' : 'Save privately'}
            className={`min-h-[40px] px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1 text-xs font-semibold transition-colors ${
              isSaved
                ? 'text-[#0A3EC2] dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            <span className="tabular-nums">{savesCount}</span>
          </button>
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightboxIdx !== null && post.mediaIds[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            onClick={() => setLightboxIdx(null)}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="w-5 h-5" />
          </button>
          <MediaImage
            src={post.mediaIds[lightboxIdx]}
            alt={post.title || 'Full photo view'}
            className="max-h-[90vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900 p-5 shadow-xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900 dark:text-white">Report Content</h4>
              <button type="button" onClick={() => setReportOpen(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Reason
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-sm"
              >
                <option>Inappropriate or offensive content</option>
                <option>Harassment or hate speech</option>
                <option>Misleading official notice claim</option>
                <option>Spam or copyright infringement</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Additional Details
              <textarea
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                rows={3}
                maxLength={1000}
                placeholder="Describe what needs moderator attention..."
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-sm"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </article>
  );
};
