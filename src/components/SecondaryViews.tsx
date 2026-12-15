import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCheck,
  FileText,
  Lock,
  LogOut,
  Moon,
  Search,
  Shield,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  fetchAllActiveUsers,
  fetchPublishedPosts,
  markAllNotificationsRead,
  markNotificationRead,
  updateUserPrivacySettings,
} from '../lib/firestoreApi';
import { useApp } from '../context/AppContext';
import { APP_VERSION, type Post, type UserProfile } from '../types/app';
import { UserAvatar, VerifiedBadge } from './CommonUI';
import { PostCard } from './PostCard';
import { ShareCardModal } from './ShareCardModal';
import { CommentsDrawer } from './CommentsDrawer';

export const NotificationsView: React.FC = () => {
  const {
    profile,
    notifications,
    announcements,
    refreshNotifications,
    hasRemoteUpdate,
    appConfig,
    applyAppUpdate,
    openUserProfile,
    setAuthModalOpen,
    showToast,
  } = useApp();

  if (!profile) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900 p-8 text-center">
        <Bell className="w-8 h-8 text-[#0A3EC2] mx-auto mb-3" />
        <h2 className="text-lg font-bold text-[#0C1B3A] dark:text-white">Notifications</h2>
        <p className="mt-1 text-sm text-slate-500">Sign in to see followers, likes, comments, and updates.</p>
        <button
          onClick={() => setAuthModalOpen(true)}
          className="mt-4 px-5 py-2.5 rounded-xl bg-[#0A3EC2] text-white text-sm font-semibold"
        >
          Sign In
        </button>
      </div>
    );
  }

  const unreadIds = notifications.filter((n) => !n.isRead).map((n) => n.id);

  const handleMarkAll = async () => {
    await markAllNotificationsRead(profile.uid, unreadIds);
    await refreshNotifications();
    showToast('All notifications marked read.', 'info');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-[#0C1B3A] dark:text-white">Notifications</h1>
        {unreadIds.length > 0 && (
          <button
            onClick={handleMarkAll}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A3EC2] dark:text-blue-300 hover:underline"
          >
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      {hasRemoteUpdate && (
        <div className="rounded-2xl bg-[#0A3EC2] text-white p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold">New App Update Available (v{appConfig.currentVersion})</div>
            <p className="text-xs text-blue-100 mt-0.5">{appConfig.releaseNotes}</p>
          </div>
          <button
            onClick={applyAppUpdate}
            className="px-4 py-2 rounded-xl bg-white text-[#0A3EC2] text-xs font-bold shrink-0"
          >
            Update Now
          </button>
        </div>
      )}

      {announcements.map((a) => (
        <div
          key={a.id}
          className="rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 p-4"
        >
          <div className="text-xs font-bold text-[#0A3EC2] dark:text-blue-300">
            Admin Announcement {a.version ? `· v${a.version}` : ''}
          </div>
          <div className="font-semibold text-sm text-[#0C1B3A] dark:text-white mt-0.5">{a.title}</div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{a.body}</p>
        </div>
      ))}

      <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 divide-y divide-slate-100 dark:divide-slate-800">
        {notifications.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No notifications yet.</p>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              onClick={async () => {
                if (!n.isRead) {
                  await markNotificationRead(profile.uid, n.id);
                  refreshNotifications();
                }
                if (n.actorId && n.actorId !== profile.uid) {
                  openUserProfile(n.actorId);
                }
              }}
              className={`p-4 flex items-start gap-3 cursor-pointer hover:bg-blue-50/40 dark:hover:bg-blue-950/30 ${
                !n.isRead ? 'bg-blue-50/60 dark:bg-blue-950/40' : ''
              }`}
            >
              <UserAvatar src={n.actorAvatar} name={n.actorName} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#0C1B3A] dark:text-white">
                  {n.title}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{n.message}</p>
                <div className="text-[11px] text-slate-400 mt-1">
                  {n.createdAt?.toDate ? n.createdAt.toDate().toLocaleString('en-IN') : 'Just now'}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const SearchView: React.FC = () => {
  const { openUserProfile } = useApp();
  const [queryText, setQueryText] = useState('');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [sharePost, setSharePost] = useState<Post | null>(null);
  const [commentPost, setCommentPost] = useState<Post | null>(null);

  useEffect(() => {
    Promise.all([fetchAllActiveUsers(80), fetchPublishedPosts(80)]).then(([u, p]) => {
      setUsers(u);
      setPosts(p);
    });
  }, []);

  const q = queryText.trim().toLowerCase();
  const matchedUsers = q
    ? users.filter(
        (u) =>
          u.fullName.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          u.bio.toLowerCase().includes(q)
      )
    : users.slice(0, 6);

  const matchedPosts = q
    ? posts.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.authorName.toLowerCase().includes(q)
      )
    : [];

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="relative">
        <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
        <input
          type="search"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search writers, @usernames, shayari, poems, keywords..."
          autoFocus
          className="w-full pl-12 pr-4 py-3 rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/60 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0A3EC2]"
        />
      </div>

      <section className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-5">
        <h2 className="text-sm font-bold text-[#0C1B3A] dark:text-white mb-3">
          {q ? `Matching Writers (${matchedUsers.length})` : 'Featured Writers'}
        </h2>
        {matchedUsers.length === 0 ? (
          <p className="text-xs text-slate-500">No writers found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {matchedUsers.map((u) => (
              <button
                key={u.uid}
                onClick={() => openUserProfile(u.uid)}
                className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 text-left"
              >
                <UserAvatar src={u.avatarUrl} name={u.fullName} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-semibold text-[#0C1B3A] dark:text-white truncate">
                      {u.fullName}
                    </span>
                    {u.isVerified && <VerifiedBadge size="sm" />}
                  </div>
                  <div className="text-xs text-slate-500 truncate">@{u.username}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {q && (
        <section className="space-y-4">
          <h2 className="text-sm font-bold text-[#0C1B3A] dark:text-white">
            Matching Writings ({matchedPosts.length})
          </h2>
          {matchedPosts.length === 0 ? (
            <p className="text-xs text-slate-500">No poems or shayari match your query.</p>
          ) : (
            matchedPosts.map((p) => (
              <PostCard
                key={p.id}
                post={p}
                onOpenShare={setSharePost}
                onOpenComments={setCommentPost}
              />
            ))
          )}
        </section>
      )}

      <ShareCardModal post={sharePost} onClose={() => setSharePost(null)} />
      <CommentsDrawer
        post={commentPost}
        onClose={() => setCommentPost(null)}
        onCommentCountChange={() => {}}
      />
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const {
    profile,
    privateInfo,
    darkMode,
    toggleDarkMode,
    appConfig,
    hasRemoteUpdate,
    applyAppUpdate,
    refreshProfile,
    logout,
    deleteMyAccount,
    showToast,
  } = useApp();

  const [policyTab, setPolicyTab] = useState<'privacy' | 'terms' | 'guidelines' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleTogglePrivacy = async (
    patch: Partial<{
      profileVisibility: 'public' | 'followers';
      allowCommentsFrom: 'everyone' | 'followers';
      showFollowersList: boolean;
    }>
  ) => {
    if (!profile || !privateInfo) return;
    await updateUserPrivacySettings(profile.uid, { ...privateInfo, ...patch });
    await refreshProfile();
    showToast('Privacy setting updated.', 'success');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <h1 className="text-xl font-bold text-[#0C1B3A] dark:text-white">Settings, Privacy &amp; Safety</h1>

      {/* Appearance & App Version */}
      <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-[#0C1B3A] dark:text-white">Reading Theme</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Switch between Royal White and Midnight Blue reading mode
            </div>
          </div>
          <button
            onClick={toggleDarkMode}
            className="px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#0A3EC2] dark:text-blue-300 text-xs font-semibold inline-flex items-center gap-2"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {darkMode ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-[#0C1B3A] dark:text-white">
              App Version: <span className="font-mono">v{APP_VERSION}</span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {hasRemoteUpdate
                ? `Update available: v${appConfig.currentVersion}`
                : 'You are on the latest release'}
            </div>
          </div>
          {hasRemoteUpdate && (
            <button
              onClick={applyAppUpdate}
              className="px-4 py-2 rounded-xl bg-[#0A3EC2] text-white text-xs font-semibold"
            >
              Update Now
            </button>
          )}
        </div>
      </div>

      {/* Privacy Controls */}
      {profile && privateInfo && (
        <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0C1B3A] dark:text-white">
            <Lock className="w-4 h-4 text-[#0A3EC2]" /> Privacy &amp; Safety Controls
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-700 dark:text-slate-300">Who can comment on your posts</span>
            <select
              value={privateInfo.allowCommentsFrom}
              onChange={(e) =>
                handleTogglePrivacy({ allowCommentsFrom: e.target.value as 'everyone' | 'followers' })
              }
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226]"
            >
              <option value="everyone">Everyone</option>
              <option value="followers">Followers Only</option>
            </select>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-700 dark:text-slate-300">
              Blocked Authors ({privateInfo.blockedUserIds.length}) · Muted ({privateInfo.mutedUserIds.length})
            </span>
            {(privateInfo.blockedUserIds.length > 0 || privateInfo.mutedUserIds.length > 0) && (
              <button
                onClick={async () => {
                  await updateUserPrivacySettings(profile.uid, {
                    ...privateInfo,
                    blockedUserIds: [],
                    mutedUserIds: [],
                  });
                  await refreshProfile();
                  showToast('Cleared blocked & muted lists.', 'info');
                }}
                className="text-[#0A3EC2] dark:text-blue-300 font-semibold hover:underline"
              >
                Reset Lists
              </button>
            )}
          </div>
        </div>
      )}

      {/* Policies & Guidelines */}
      <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0C1B3A] dark:text-white">
          <FileText className="w-4 h-4 text-[#0A3EC2]" /> Legal &amp; Community Policies
        </div>
        <div className="flex flex-wrap gap-2">
          {([
            { id: 'privacy', label: 'Privacy Policy' },
            { id: 'terms', label: 'Terms & Conditions' },
            { id: 'guidelines', label: 'Community Guidelines' },
          ] as const).map((item) => (
            <button
              key={item.id}
              onClick={() => setPolicyTab(policyTab === item.id ? null : item.id)}
              className="px-3.5 py-2 rounded-xl border border-blue-100 dark:border-blue-800 text-xs font-semibold text-[#0A3EC2] dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40"
            >
              {item.label}
            </button>
          ))}
        </div>
        {policyTab && (
          <div className="rounded-xl bg-slate-50 dark:bg-[#081226] p-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {policyTab === 'privacy' &&
              'Privacy Policy: Your email, saved posts, and safety lists are stored in isolated private collections accessible only to you. We never sell personal data or expose private bookmarks.'}
            {policyTab === 'terms' &&
              'Terms & Conditions: Writers retain authorship of their original Shayari, poems, and photographs. Only the administrator may issue Blue Verification Badges. User-created notices on Notice Board must be truthful and are labeled as community-created.'}
            {policyTab === 'guidelines' &&
              'Community Guidelines: Respect fellow writers, avoid hate speech or harassment, credit original poets when quoting, and report abusive content or misleading notices for moderation review.'}
          </div>
        )}
      </div>

      {/* Account Session & Deletion */}
      {profile && (
        <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-5 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <LogOut className="w-4 h-4" /> Log Out
          </button>

          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:underline"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Account
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-600 font-semibold">Confirm permanent deletion?</span>
              <button
                onClick={deleteMyAccount}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
              >
                Delete Permanently
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="px-2 py-1.5 text-xs text-slate-500"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-slate-400 justify-center pt-2">
        <Shield className="w-3.5 h-3.5" />
        <span>Protected by role-based access control &amp; HTTPS session encryption</span>
      </div>
    </div>
  );
};
