import React, { useEffect, useState } from 'react';
import { Flag, Heart, MessageCircle, Reply, Send, Trash2, X } from 'lucide-react';
import {
  addCommentToPost,
  deleteCommentFromPost,
  fetchCommentsForPost,
  submitReport,
  toggleLikeComment,
} from '../lib/firestoreApi';
import { useApp } from '../context/AppContext';
import type { Comment, Post } from '../types/app';
import { UserAvatar, VerifiedBadge } from './CommonUI';

interface Props {
  post: Post | null;
  onClose: () => void;
  onCommentCountChange: (postId: string, delta: number) => void;
}

export const CommentsDrawer: React.FC<Props> = ({ post, onClose, onCommentCountChange }) => {
  const { profile, isAdmin, setAuthModalOpen, openUserProfile, showToast } = useApp();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState('');
  const [replyTarget, setReplyTarget] = useState<Comment | null>(null);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!post) return;
    setLoading(true);
    fetchCommentsForPost(post.id)
      .then((list) => setComments(list))
      .catch(() => showToast('Could not load comments.', 'error'))
      .finally(() => setLoading(false));
  }, [post, showToast]);

  if (!post) return null;

  const topLevel = comments.filter((c) => !c.parentCommentId);
  const repliesMap = comments.reduce<Record<string, Comment[]>>((acc, c) => {
    if (c.parentCommentId) {
      acc[c.parentCommentId] = acc[c.parentCommentId] || [];
      acc[c.parentCommentId].push(c);
    }
    return acc;
  }, {});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      setAuthModalOpen(true);
      return;
    }
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      const created = await addCommentToPost(
        post,
        profile,
        text,
        replyTarget ? replyTarget.id : '',
        replyTarget?.authorId
      );
      setComments((prev) => [...prev, created]);
      onCommentCountChange(post.id, 1);
      setText('');
      setReplyTarget(null);
    } catch {
      showToast('Failed to post comment.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (c: Comment) => {
    try {
      await deleteCommentFromPost(post.id, c.id);
      setComments((prev) => prev.filter((item) => item.id !== c.id));
      onCommentCountChange(post.id, -1);
      showToast('Comment removed.', 'info');
    } catch {
      showToast('Failed to delete comment.', 'error');
    }
  };

  const handleLikeComment = async (c: Comment) => {
    if (!profile) {
      setAuthModalOpen(true);
      return;
    }
    const currently = Boolean(likedIds[c.id]);
    try {
      const next = await toggleLikeComment(post.id, c.id, profile.uid, currently);
      setLikedIds((prev) => ({ ...prev, [c.id]: next }));
      setComments((prev) =>
        prev.map((item) =>
          item.id === c.id ? { ...item, likesCount: item.likesCount + (next ? 1 : -1) } : item
        )
      );
    } catch {
      showToast('Could not update comment like.', 'error');
    }
  };

  const handleReportComment = async (c: Comment) => {
    if (!profile) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await submitReport(profile.uid, {
        targetType: 'comment',
        targetId: c.id,
        postId: post.id,
        reason: 'Abusive or inappropriate comment',
        details: c.content.slice(0, 200),
      });
      showToast('Comment reported for moderation review.', 'success');
    } catch {
      showToast('Could not submit report.', 'error');
    }
  };

  const renderComment = (c: Comment, isReply = false) => (
    <div key={c.id} className={`${isReply ? 'ml-10 mt-2.5 pl-3 border-l border-blue-100 dark:border-blue-900' : 'py-3 border-b border-slate-100 dark:border-slate-800'}`}>
      <div className="flex items-start gap-2.5">
        <button onClick={() => { onClose(); openUserProfile(c.authorId); }} className="shrink-0">
          <UserAvatar src={c.authorAvatar} name={c.authorName} size="sm" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => { onClose(); openUserProfile(c.authorId); }}
              className="text-xs font-semibold text-[#0C1B3A] dark:text-white hover:underline"
            >
              {c.authorName}
            </button>
            {c.authorVerified && <VerifiedBadge size="sm" />}
            <span className="text-[11px] text-slate-400">@{c.authorUsername}</span>
          </div>
          <p className="mt-1 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap break-words">
            {c.content}
          </p>
          <div className="mt-1.5 flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <button
              onClick={() => handleLikeComment(c)}
              className={`inline-flex items-center gap-1 hover:text-[#0A3EC2] ${
                likedIds[c.id] ? 'text-rose-600 font-semibold' : ''
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${likedIds[c.id] ? 'fill-current' : ''}`} />
              <span className="tabular-nums">{c.likesCount}</span>
            </button>
            {!isReply && (
              <button
                onClick={() => setReplyTarget(c)}
                className="inline-flex items-center gap-1 hover:text-[#0A3EC2]"
              >
                <Reply className="w-3.5 h-3.5" />
                Reply
              </button>
            )}
            {(profile?.uid === c.authorId || isAdmin) && (
              <button
                onClick={() => handleDelete(c)}
                className="inline-flex items-center gap-1 text-rose-600 hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            )}
            {profile?.uid !== c.authorId && (
              <button
                onClick={() => handleReportComment(c)}
                className="inline-flex items-center gap-1 hover:text-amber-600"
              >
                <Flag className="w-3 h-3" />
                Report
              </button>
            )}
          </div>
        </div>
      </div>
      {!isReply && repliesMap[c.id]?.map((rep) => renderComment(rep, true))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#061333]/60 backdrop-blur-sm">
      <div className="w-full sm:max-w-lg max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900 shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-[#0A3EC2] dark:text-blue-400" />
            <h3 className="text-base font-bold text-[#0C1B3A] dark:text-white">
              Comments ({comments.length})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-2">
          {loading ? (
            <p className="py-10 text-center text-sm text-slate-500">Loading comments...</p>
          ) : topLevel.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No comments yet. Share your appreciation or thoughts!
            </p>
          ) : (
            topLevel.map((c) => renderComment(c))
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1733] rounded-b-2xl"
        >
          {replyTarget && (
            <div className="mb-2 flex items-center justify-between text-xs text-[#0A3EC2] dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 px-3 py-1.5 rounded-lg">
              <span>Replying to @{replyTarget.authorUsername}</span>
              <button type="button" onClick={() => setReplyTarget(null)} className="hover:underline">
                Cancel
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={profile ? 'Write a thoughtful comment...' : 'Sign in to comment...'}
              maxLength={2000}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0A3EC2]"
            />
            <button
              type="submit"
              disabled={submitting || !text.trim()}
              className="px-4 py-2.5 rounded-xl bg-[#0A3EC2] text-white text-sm font-semibold hover:bg-[#08329E] transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
