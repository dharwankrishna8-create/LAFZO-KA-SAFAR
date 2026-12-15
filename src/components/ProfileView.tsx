import React, { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  Camera,
  Edit3,
  ExternalLink,
  Globe,
  Instagram,
  Share2,
  UserCheck,
  UserPlus,
  Users,
  X,
  Youtube,
} from 'lucide-react';
import {
  fetchFollowLists,
  fetchPostsByIds,
  fetchUserPosts,
  fetchUserProfile,
  toggleFollowUser,
  updateMyProfile,
} from '../lib/firestoreApi';
import { uploadImageFile } from '../lib/media';
import { useApp } from '../context/AppContext';
import type { Post, SocialLinks, UserProfile } from '../types/app';
import { MediaImage, UserAvatar, VerifiedBadge } from './CommonUI';
import { PostCard } from './PostCard';
import { ShareCardModal } from './ShareCardModal';
import { CommentsDrawer } from './CommentsDrawer';

export const ProfileView: React.FC = () => {
  const {
    profile: myProfile,
    viewingUserId,
    savedPostIds,
    followingIds,
    setFollowingIds,
    setAuthModalOpen,
    openUserProfile,
    openEditorWithPost,
    refreshProfile,
    showToast,
  } = useApp();

  const targetUid = viewingUserId || myProfile?.uid || null;
  const isOwn = Boolean(myProfile && targetUid === myProfile.uid);

  const [viewedUser, setViewedUser] = useState<UserProfile | null>(null);
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<'all' | 'media' | 'notices' | 'saved' | 'drafts'>('all');
  const [sharePost, setSharePost] = useState<Post | null>(null);
  const [commentPost, setCommentPost] = useState<Post | null>(null);

  // Followers/Following list modal
  const [followModal, setFollowModal] = useState<'followers' | 'following' | null>(null);
  const [followLists, setFollowLists] = useState<{
    followers: Array<{ id: string; name: string; username: string; avatar: string }>;
    following: Array<{ id: string; name: string; username: string; avatar: string }>;
  }>({ followers: [], following: [] });

  // Edit Profile Modal
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [editCover, setEditCover] = useState('');
  const [editLinks, setEditLinks] = useState<SocialLinks>({});
  const [savingProfile, setSavingProfile] = useState(false);

  const loadProfileData = useCallback(async () => {
    if (!targetUid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [userDoc, posts] = await Promise.all([
        fetchUserProfile(targetUid),
        fetchUserPosts(targetUid, isOwn),
      ]);
      setViewedUser(userDoc);
      setUserPosts(posts);
      if (isOwn && savedPostIds.length > 0) {
        const saved = await fetchPostsByIds(savedPostIds);
        setSavedPosts(saved);
      } else {
        setSavedPosts([]);
      }
    } catch {
      showToast('Could not load profile.', 'error');
    } finally {
      setLoading(false);
    }
  }, [targetUid, isOwn, savedPostIds, showToast]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  if (!targetUid) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900 p-8 text-center">
        <h2 className="text-lg font-bold text-[#0C1B3A] dark:text-white">Your Literary Profile</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Sign in to build your personal literary profile, save poems privately, and connect with writers.
        </p>
        <button
          onClick={() => setAuthModalOpen(true)}
          className="mt-5 px-6 py-2.5 rounded-xl bg-[#0A3EC2] text-white text-sm font-semibold hover:bg-[#08329E]"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  if (loading || !viewedUser) {
    return (
      <div className="max-w-3xl mx-auto h-80 rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900 animate-pulse" />
    );
  }

  const isFollowing = followingIds.includes(viewedUser.uid);

  const openEditModal = () => {
    setEditName(viewedUser.fullName);
    setEditUsername(viewedUser.username);
    setEditBio(viewedUser.bio || '');
    setEditAvatar(viewedUser.avatarUrl || '');
    setEditCover(viewedUser.coverUrl || '');
    setEditLinks(viewedUser.socialLinks || {});
    setEditOpen(true);
  };

  const handleUploadProfileImg = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'avatar' | 'cover'
  ) => {
    const file = e.target.files?.[0];
    if (!file || !myProfile) return;
    try {
      const ref = await uploadImageFile(file, myProfile.uid, kind === 'avatar' ? 600 : 1200);
      if (kind === 'avatar') setEditAvatar(ref);
      else setEditCover(ref);
      showToast(`${kind === 'avatar' ? 'Profile photo' : 'Cover photo'} ready.`, 'success');
    } catch {
      showToast('Failed to upload image.', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myProfile) return;
    setSavingProfile(true);
    try {
      const updated = await updateMyProfile(myProfile.uid, myProfile.username, {
        fullName: editName,
        username: editUsername,
        bio: editBio,
        avatarUrl: editAvatar,
        coverUrl: editCover,
        socialLinks: editLinks,
      });
      setViewedUser(updated);
      await refreshProfile();
      setEditOpen(false);
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!myProfile) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const next = await toggleFollowUser(myProfile, viewedUser, isFollowing);
      setFollowingIds((ids) =>
        next ? [...ids, viewedUser.uid] : ids.filter((id) => id !== viewedUser.uid)
      );
      setViewedUser((u) =>
        u ? { ...u, followersCount: Math.max(0, u.followersCount + (next ? 1 : -1)) } : u
      );
      showToast(next ? `Following ${viewedUser.fullName}` : `Unfollowed ${viewedUser.fullName}`, 'info');
    } catch {
      showToast('Could not update follow status.', 'error');
    }
  };

  const openFollowList = async (kind: 'followers' | 'following') => {
    setFollowModal(kind);
    try {
      const lists = await fetchFollowLists(viewedUser.uid);
      setFollowLists(lists);
    } catch {
      showToast('Could not load list.', 'error');
    }
  };

  const handleShareProfile = async () => {
    const shareText = `${viewedUser.fullName} (@${viewedUser.username}) on लफ़्ज़ों का सफ़र (Lafzon Ka Safar)`;
    if (navigator.share) {
      navigator.share({ title: viewedUser.fullName, text: shareText, url: window.location.href }).catch(() => {});
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareText);
      showToast('Profile details copied!', 'success');
    }
  };

  const publishedPosts = userPosts.filter((p) => !p.isDraft && !p.isModeratedHidden);
  const draftPosts = userPosts.filter((p) => p.isDraft);
  const displayedPosts =
    subTab === 'all'
      ? publishedPosts
      : subTab === 'media'
        ? publishedPosts.filter((p) => p.mediaIds.length > 0)
        : subTab === 'notices'
          ? publishedPosts.filter((p) => p.isNotice)
          : subTab === 'saved'
            ? savedPosts
            : draftPosts;

  const socialItems = [
    { key: 'instagram' as const, label: 'Instagram', icon: Instagram },
    { key: 'youtube' as const, label: 'YouTube', icon: Youtube },
    { key: 'facebook' as const, label: 'Facebook', icon: Globe },
    { key: 'x' as const, label: 'X', icon: ExternalLink },
    { key: 'website' as const, label: 'Website', icon: Globe },
    { key: 'other' as const, label: 'Link', icon: ExternalLink },
  ].filter((item) => Boolean(viewedUser.socialLinks?.[item.key]));

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Profile Card (Inspired by user's profile screenshot) */}
      <section className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 overflow-hidden shadow-xs">
        {/* Cover Photo */}
        <div className="relative h-44 sm:h-56 bg-gradient-to-r from-[#0A3EC2] via-[#1751DE] to-[#082B87]">
          {viewedUser.coverUrl && (
            <MediaImage
              src={viewedUser.coverUrl}
              alt={`${viewedUser.fullName} cover`}
              className="w-full h-full object-cover"
            />
          )}
          <button
            onClick={handleShareProfile}
            title="Share profile"
            className="absolute top-3 right-3 p-2.5 rounded-xl bg-black/35 text-white hover:bg-black/50 backdrop-blur-xs"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>

        {/* Avatar + Action Button Row */}
        <div className="px-5 sm:px-6 pb-6">
          <div className="flex items-end justify-between gap-4 -mt-12 sm:-mt-14 relative z-10">
            <div className="rounded-full p-1 bg-white dark:bg-[#0F1E3E] shadow-md">
              <UserAvatar src={viewedUser.avatarUrl} name={viewedUser.fullName} size="xl" />
            </div>

            <div className="pb-1">
              {isOwn ? (
                <button
                  onClick={openEditModal}
                  className="px-4 py-2 rounded-full border-2 border-[#0A3EC2] text-[#0A3EC2] dark:text-blue-300 dark:border-blue-400 text-xs sm:text-sm font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/60 transition-colors inline-flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Profile
                </button>
              ) : (
                <button
                  onClick={handleFollowToggle}
                  className={`px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-1.5 ${
                    isFollowing
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-[#0A3EC2] dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                      : 'bg-[#0A3EC2] text-white hover:bg-[#08329E]'
                  }`}
                >
                  {isFollowing ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
              )}
            </div>
          </div>

          {/* Identity & Verified Badge */}
          <div className="mt-3">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-[#0C1B3A] dark:text-white">
                {viewedUser.fullName}
              </h1>
              {viewedUser.isVerified && <VerifiedBadge size="md" />}
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">@{viewedUser.username}</p>
          </div>

          {/* Unlimited Detailed Bio */}
          {viewedUser.bio && (
            <p className="mt-3 text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {viewedUser.bio}
            </p>
          )}

          {/* Clickable Social Links */}
          {socialItems.length > 0 && (
            <div className="mt-3.5 flex flex-wrap items-center gap-3">
              {socialItems.map(({ key, label, icon: Icon }) => (
                <a
                  key={key}
                  href={viewedUser.socialLinks[key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A3EC2] dark:text-blue-400 hover:underline"
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </a>
              ))}
            </div>
          )}

          {/* Tabular Counts */}
          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-6 flex-wrap text-sm">
            <button
              onClick={() => openFollowList('followers')}
              className="hover:text-[#0A3EC2] dark:hover:text-blue-300 transition-colors"
            >
              <strong className="tabular-nums text-[#0C1B3A] dark:text-white">
                {viewedUser.followersCount}
              </strong>{' '}
              <span className="text-slate-500 dark:text-slate-400">Followers</span>
            </button>
            <button
              onClick={() => openFollowList('following')}
              className="hover:text-[#0A3EC2] dark:hover:text-blue-300 transition-colors"
            >
              <strong className="tabular-nums text-[#0C1B3A] dark:text-white">
                {viewedUser.followingCount}
              </strong>{' '}
              <span className="text-slate-500 dark:text-slate-400">Following</span>
            </button>
            <div>
              <strong className="tabular-nums text-[#0C1B3A] dark:text-white">
                {publishedPosts.length}
              </strong>{' '}
              <span className="text-slate-500 dark:text-slate-400">Posts</span>
            </div>
          </div>
        </div>
      </section>

      {/* Profile Content Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {([
          { id: 'all', label: 'All Posts' },
          { id: 'media', label: 'Media' },
          { id: 'notices', label: 'Notices' },
          ...(isOwn
            ? [
                { id: 'saved' as const, label: `Saved (${savedPostIds.length})` },
                { id: 'drafts' as const, label: `Drafts (${draftPosts.length})` },
              ]
            : []),
        ] as const).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              subTab === tab.id
                ? 'bg-[#0A3EC2] text-white'
                : 'bg-white dark:bg-[#0F1E3E] text-slate-600 dark:text-slate-300 border border-blue-100 dark:border-blue-900/50 hover:bg-blue-50 dark:hover:bg-blue-950/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Posts List */}
      <div className="space-y-4">
        {displayedPosts.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            {subTab === 'saved' ? (
              <div className="space-y-2">
                <Bookmark className="w-6 h-6 text-[#0A3EC2] mx-auto" />
                <p>No saved posts yet. Bookmark any Shayari or poem to keep it privately here.</p>
              </div>
            ) : (
              'Nothing published in this section yet.'
            )}
          </div>
        ) : subTab === 'drafts' ? (
          displayedPosts.map((d) => (
            <div
              key={d.id}
              className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-5 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#0A3EC2] dark:text-blue-300">
                  Draft · {d.category}
                </div>
                <div className="font-bold text-slate-900 dark:text-white truncate">
                  {d.title || 'Untitled Draft'}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                  {d.content}
                </p>
              </div>
              <button
                onClick={() => openEditorWithPost(d)}
                className="px-4 py-2 rounded-xl bg-[#0A3EC2] text-white text-xs font-semibold shrink-0 hover:bg-[#08329E]"
              >
                Continue Editing
              </button>
            </div>
          ))
        ) : (
          displayedPosts.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              onOpenShare={setSharePost}
              onOpenComments={setCommentPost}
              onDeleted={(id) => {
                setUserPosts((prev) => prev.filter((item) => item.id !== id));
                setSavedPosts((prev) => prev.filter((item) => item.id !== id));
              }}
            />
          ))
        )}
      </div>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061333]/65 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900 p-5 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-[#0C1B3A] dark:text-white">Edit Profile</h3>
              <button type="button" onClick={() => setEditOpen(false)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="cursor-pointer rounded-xl border border-dashed border-blue-300 dark:border-blue-700 p-3 flex items-center gap-3 hover:bg-blue-50/50 dark:hover:bg-blue-950/30">
                <Camera className="w-5 h-5 text-[#0A3EC2]" />
                <div className="text-xs">
                  <div className="font-semibold text-slate-800 dark:text-white">Profile Picture</div>
                  <div className="text-slate-500">Tap to upload</div>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadProfileImg(e, 'avatar')}
                  className="hidden"
                />
              </label>

              <label className="cursor-pointer rounded-xl border border-dashed border-blue-300 dark:border-blue-700 p-3 flex items-center gap-3 hover:bg-blue-50/50 dark:hover:bg-blue-950/30">
                <Camera className="w-5 h-5 text-[#0A3EC2]" />
                <div className="text-xs">
                  <div className="font-semibold text-slate-800 dark:text-white">Cover Photo</div>
                  <div className="text-slate-500">Tap to upload</div>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleUploadProfileImg(e, 'cover')}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Full Name
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  maxLength={80}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-sm text-slate-900 dark:text-white"
                />
              </label>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Unique Username
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  required
                  minLength={3}
                  maxLength={32}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-sm text-slate-900 dark:text-white"
                />
              </label>
            </div>

            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Detailed Bio (No restrictive character limit)
              <textarea
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                rows={4}
                maxLength={5000}
                placeholder="Share your poetic journey, interests, achievements..."
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-sm text-slate-900 dark:text-white"
              />
            </label>

            <div className="space-y-2.5 pt-1">
              <div className="text-xs font-bold text-[#0C1B3A] dark:text-white">
                Social Media &amp; Website Links
              </div>
              {([
                { key: 'instagram', label: 'Instagram URL' },
                { key: 'facebook', label: 'Facebook URL' },
                { key: 'x', label: 'X (Twitter) URL' },
                { key: 'youtube', label: 'YouTube URL' },
                { key: 'website', label: 'Personal Website' },
                { key: 'other', label: 'Other Link' },
              ] as const).map(({ key, label }) => (
                <input
                  key={key}
                  type="text"
                  value={editLinks[key] || ''}
                  onChange={(e) => setEditLinks((prev) => ({ ...prev, [key]: e.target.value }))}
                  placeholder={label}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-xs text-slate-900 dark:text-white"
                />
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2 rounded-xl bg-[#0A3EC2] text-white text-xs font-semibold hover:bg-[#08329E] disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Followers / Following Modal */}
      {followModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md max-h-[75vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900 p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 font-bold text-[#0C1B3A] dark:text-white capitalize">
                <Users className="w-4 h-4 text-[#0A3EC2]" />
                {followModal}
              </div>
              <button onClick={() => setFollowModal(null)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="mt-3 space-y-2.5">
              {followLists[followModal].length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No users in this list yet.</p>
              ) : (
                followLists[followModal].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setFollowModal(null);
                      openUserProfile(item.id);
                    }}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-950/40 text-left"
                  >
                    <UserAvatar src={item.avatar} name={item.name} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-500">@{item.username}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ShareCardModal post={sharePost} onClose={() => setSharePost(null)} />
      <CommentsDrawer
        post={commentPost}
        onClose={() => setCommentPost(null)}
        onCommentCountChange={(postId, delta) => {
          setUserPosts((prev) =>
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
