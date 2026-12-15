import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Feather, Megaphone, Search, Sparkles, UserPlus } from 'lucide-react';
import {
  fetchAllActiveUsers,
  fetchPublishedPosts,
  toggleFollowUser,
} from '../lib/firestoreApi';
import { useApp } from '../context/AppContext';
import {
  ALL_CATEGORIES,
  CATEGORY_LABELS_HI,
  type Post,
  type PostCategory,
  type UserProfile,
} from '../types/app';
import { PostCard } from './PostCard';
import { ShareCardModal } from './ShareCardModal';
import { CommentsDrawer } from './CommentsDrawer';
import { UserAvatar, VerifiedBadge } from './CommonUI';

interface Props {
  mode: 'home' | 'following';
}

export const HomeFeed: React.FC<Props> = ({ mode }) => {
  const {
    profile,
    privateInfo,
    followingIds,
    setFollowingIds,
    announcements,
    appConfig,
    setActiveTab,
    setAuthModalOpen,
    openUserProfile,
    showToast,
  } = useApp();

  const [posts, setPosts] = useState<Post[]>([]);
  const [suggestedCreators, setSuggestedCreators] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'All' | PostCategory>('All');
  const [inlineSearch, setInlineSearch] = useState('');
  const [sharePost, setSharePost] = useState<Post | null>(null);
  const [commentPost, setCommentPost] = useState<Post | null>(null);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const [fetchedPosts, users] = await Promise.all([
        fetchPublishedPosts(80),
        fetchAllActiveUsers(24),
      ]);
      setPosts(fetchedPosts);
      setSuggestedCreators(users.filter((u) => u.uid !== profile?.uid).slice(0, 6));
    } catch {
      showToast('Could not load feed.', 'error');
    } finally {
      setLoading(false);
    }
  }, [profile?.uid, showToast]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const hiddenAuthors = useMemo(() => {
    const blocked = privateInfo?.blockedUserIds || [];
    const muted = privateInfo?.mutedUserIds || [];
    return new Set([...blocked, ...muted]);
  }, [privateInfo]);

  const filteredPosts = useMemo(() => {
    const q = inlineSearch.trim().toLowerCase();
    return posts.filter((p) => {
      if (hiddenAuthors.has(p.authorId)) return false;
      if (mode === 'following' && !followingIds.includes(p.authorId)) return false;
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (q) {
        const hay = `${p.title} ${p.content} ${p.authorName} ${p.authorUsername} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, hiddenAuthors, mode, followingIds, selectedCategory, inlineSearch]);

  const categories = (appConfig.categories?.length ? appConfig.categories : ALL_CATEGORIES) as PostCategory[];

  const handleQuickFollow = async (creator: UserProfile) => {
    if (!profile) {
      setAuthModalOpen(true);
      return;
    }
    const currently = followingIds.includes(creator.uid);
    try {
      const next = await toggleFollowUser(profile, creator, currently);
      setFollowingIds((ids) =>
        next ? [...ids, creator.uid] : ids.filter((id) => id !== creator.uid)
      );
      showToast(next ? `Following ${creator.fullName}` : `Unfollowed ${creator.fullName}`, 'info');
    } catch {
      showToast('Could not update follow status.', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Main Feed Column */}
      <div className="lg:col-span-8 space-y-5">
        {/* Literary Welcome Banner */}
        <section className="rounded-2xl bg-gradient-to-br from-[#0A3EC2] to-[#07267A] text-white p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold font-literary tracking-tight">
                {mode === 'following' ? 'Following Feed' : appConfig.appName}
              </h1>
              <p className="mt-1 text-sm text-blue-100">
                {mode === 'following'
                  ? 'Stories, Shayari, and verses from writers you follow.'
                  : `${appConfig.tagline} — जहाँ हर सोच को शब्द मिलें।`}
              </p>
            </div>
            <button
              onClick={() => (profile ? setActiveTab('write') : setAuthModalOpen(true))}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0A3EC2] font-semibold text-sm hover:bg-blue-50 transition-colors shrink-0 whitespace-nowrap"
            >
              <Feather className="w-4 h-4" />
              {profile ? 'Write Shayari / Poem' : 'Join & Write'}
            </button>
          </div>
        </section>

        {/* Active Admin Announcements */}
        {announcements.length > 0 && mode === 'home' && (
          <div className="space-y-2.5">
            {announcements.slice(0, 2).map((ann) => (
              <div
                key={ann.id}
                className="rounded-2xl bg-blue-50/90 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-4 py-3.5 flex items-start gap-3"
              >
                <Megaphone className="w-5 h-5 text-[#0A3EC2] dark:text-blue-400 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-[#0C1B3A] dark:text-white">
                    {ann.title}
                    {ann.version && (
                      <span className="ml-2 text-xs font-mono text-[#0A3EC2] dark:text-blue-300">
                        v{ann.version}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                    {ann.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="search"
              value={inlineSearch}
              onChange={(e) => setInlineSearch(e.target.value)}
              placeholder="Search shayari, poems, writers, @username, or keywords..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/60 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0A3EC2]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              onClick={() => setSelectedCategory('All')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === 'All'
                  ? 'bg-[#0A3EC2] text-white'
                  : 'bg-white dark:bg-[#0F1E3E] text-slate-600 dark:text-slate-300 border border-blue-100 dark:border-blue-900/50 hover:bg-blue-50 dark:hover:bg-blue-950/60'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#0A3EC2] text-white'
                    : 'bg-white dark:bg-[#0F1E3E] text-slate-600 dark:text-slate-300 border border-blue-100 dark:border-blue-900/50 hover:bg-blue-50 dark:hover:bg-blue-950/60'
                }`}
              >
                {CATEGORY_LABELS_HI[cat] || cat}
              </button>
            ))}
          </div>
        </div>

        {/* Feed Stream */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/40 animate-pulse"
              />
            ))}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-10 text-center">
            <Sparkles className="w-8 h-8 text-[#0A3EC2] dark:text-blue-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-[#0C1B3A] dark:text-white">
              {mode === 'following'
                ? 'Your Following feed is quiet'
                : 'No writings match this filter yet'}
            </h3>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {mode === 'following'
                ? 'Follow poets and storytellers from Discover to see their latest Shayari and creations here.'
                : 'Be the first to share a Shayari, poem, thought, or creative notice in this category.'}
            </p>
            <div className="mt-4 flex justify-center gap-3">
              {mode === 'following' ? (
                <button
                  onClick={() => setActiveTab('home')}
                  className="px-4 py-2 rounded-xl bg-[#0A3EC2] text-white text-sm font-semibold hover:bg-[#08329E]"
                >
                  Discover Creators
                </button>
              ) : (
                <button
                  onClick={() => (profile ? setActiveTab('write') : setAuthModalOpen(true))}
                  className="px-4 py-2 rounded-xl bg-[#0A3EC2] text-white text-sm font-semibold hover:bg-[#08329E]"
                >
                  Publish Now
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPosts.map((p) => (
              <PostCard
                key={p.id}
                post={p}
                onOpenShare={(item) => setSharePost(item)}
                onOpenComments={(item) => setCommentPost(item)}
                onDeleted={(id) => setPosts((prev) => prev.filter((item) => item.id !== id))}
                onPostUpdated={(updated) =>
                  setPosts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
                }
              />
            ))}
          </div>
        )}
      </div>

      {/* Desktop Right Column: Discover Writers & Quick Tools */}
      <aside className="lg:col-span-4 space-y-5">
        <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-5">
          <h2 className="text-sm font-bold text-[#0C1B3A] dark:text-white">
            Discover Writers &amp; Poets
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Connect with Hindi &amp; English voices on Lafzon Ka Safar
          </p>

          <div className="mt-4 space-y-3">
            {suggestedCreators.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                Creators will appear here as members join.
              </p>
            ) : (
              suggestedCreators.map((creator) => {
                const isFol = followingIds.includes(creator.uid);
                return (
                  <div key={creator.uid} className="flex items-center justify-between gap-2.5">
                    <button
                      onClick={() => openUserProfile(creator.uid)}
                      className="flex items-center gap-2.5 min-w-0 text-left"
                    >
                      <UserAvatar src={creator.avatarUrl} name={creator.fullName} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-semibold text-[#0C1B3A] dark:text-white truncate">
                            {creator.fullName}
                          </span>
                          {creator.isVerified && <VerifiedBadge size="sm" />}
                        </div>
                        <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          @{creator.username}
                        </span>
                      </div>
                    </button>
                    <button
                      onClick={() => handleQuickFollow(creator)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                        isFol
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-[#0A3EC2] dark:text-blue-300'
                          : 'border border-blue-200 dark:border-blue-800 text-[#0A3EC2] dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/50'
                      }`}
                    >
                      {isFol ? 'Following' : (
                        <span className="inline-flex items-center gap-1">
                          <UserPlus className="w-3 h-3" /> Follow
                        </span>
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-blue-50/70 dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#0C1B3A] dark:text-white">
            Notice Board Studio
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Design wedding invitations, festival greetings, awareness posters, and public notices with custom typography, colors, and instant JPG/PNG export.
          </p>
          <button
            onClick={() => setActiveTab('notice')}
            className="w-full py-2.5 rounded-xl bg-[#0A3EC2] text-white text-xs font-semibold hover:bg-[#08329E] transition-colors"
          >
            Open Notice Board Maker
          </button>
        </div>
      </aside>

      <ShareCardModal post={sharePost} onClose={() => setSharePost(null)} />
      <CommentsDrawer
        post={commentPost}
        onClose={() => setCommentPost(null)}
        onCommentCountChange={(postId, delta) => {
          setPosts((prev) =>
            prev.map((item) =>
              item.id === postId
                ? { ...item, commentsCount: Math.max(0, item.commentsCount + delta) }
                : item
            )
          );
        }}
      />
    </div>
  );
};
