import React, { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  Bell,
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  LayoutDashboard,
  Palette,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import {
  adminBroadcastNotification,
  adminDeactivateAnnouncement,
  adminDeletePost,
  adminFetchAllPosts,
  adminFetchAllReports,
  adminFetchAllUsers,
  adminPublishAnnouncement,
  adminResolveReport,
  adminSaveAppConfig,
  adminSetPostVisibility,
  adminSetUserStatus,
  adminSetUserVerification,
} from '../lib/firestoreApi';
import { uploadImageFile } from '../lib/media';
import { useApp } from '../context/AppContext';
import type { Post, ReportItem, UserProfile } from '../types/app';
import { UserAvatar, VerifiedBadge } from './CommonUI';

export const AdminDashboard: React.FC = () => {
  const { profile, isAdmin, appConfig, announcements, refreshAppMeta, showToast } = useApp();

  const [tab, setTab] = useState<'users' | 'content' | 'reports' | 'branding' | 'updates'>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Branding & Release Form State
  const [cfgName, setCfgName] = useState(appConfig.appName);
  const [cfgTagline, setCfgTagline] = useState(appConfig.tagline);
  const [cfgLogo, setCfgLogo] = useState(appConfig.logoUrl);
  const [cfgColor, setCfgColor] = useState(appConfig.primaryColor);
  const [cfgCategories, setCfgCategories] = useState(appConfig.categories.join(', '));
  const [cfgVersion, setCfgVersion] = useState(appConfig.currentVersion);
  const [cfgNotes, setCfgNotes] = useState(appConfig.releaseNotes);
  const [cfgMandatory, setCfgMandatory] = useState(appConfig.updateRequired);

  // Broadcast Announcement Form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annKind, setAnnKind] = useState<'announcement' | 'update'>('announcement');

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [u, p, r] = await Promise.all([
        adminFetchAllUsers(),
        adminFetchAllPosts(),
        adminFetchAllReports(),
      ]);
      setUsers(u);
      setPosts(p);
      setReports(r);
    } catch {
      showToast('Failed to load admin records.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  if (!isAdmin || !profile) {
    return (
      <div className="max-w-lg mx-auto rounded-2xl bg-white dark:bg-[#0F1E3E] border border-rose-200 dark:border-rose-900 p-8 text-center">
        <ShieldCheck className="w-10 h-10 text-rose-600 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-[#0C1B3A] dark:text-white">Administrator Access Only</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          This dashboard and all verification/configuration permissions are locked strictly to the verified application administrator.
        </p>
      </div>
    );
  }

  const handleToggleBlueTick = async (user: UserProfile) => {
    try {
      const next = !user.isVerified;
      await adminSetUserVerification(user.uid, next);
      setUsers((prev) => prev.map((u) => (u.uid === user.uid ? { ...u, isVerified: next } : u)));
      showToast(
        next ? `Granted blue verification badge to @${user.username}` : `Removed blue badge from @${user.username}`,
        'success'
      );
    } catch {
      showToast('Could not update verification badge.', 'error');
    }
  };

  const handleToggleSuspend = async (user: UserProfile) => {
    if (user.uid === profile.uid) {
      showToast('Cannot suspend the active administrator account.', 'error');
      return;
    }
    const next = user.status === 'active' ? 'suspended' : 'active';
    try {
      await adminSetUserStatus(user.uid, next);
      setUsers((prev) => prev.map((u) => (u.uid === user.uid ? { ...u, status: next } : u)));
      showToast(`Account @${user.username} is now ${next}.`, 'info');
    } catch {
      showToast('Could not update account status.', 'error');
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminSaveAppConfig({
        appName: cfgName.trim() || 'लफ़्ज़ों का सफ़र',
        tagline: cfgTagline.trim() || 'हर लफ़्ज़ की अपनी एक कहानी।',
        logoUrl: cfgLogo.trim(),
        primaryColor: cfgColor,
        categories: cfgCategories
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        currentVersion: cfgVersion.trim(),
        releaseNotes: cfgNotes.trim(),
        updateRequired: cfgMandatory,
      });
      await refreshAppMeta();
      showToast('Application configuration saved!', 'success');
    } catch {
      showToast('Could not save application settings.', 'error');
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    try {
      await adminPublishAnnouncement(profile, {
        title: annTitle,
        body: annBody,
        kind: annKind,
        version: annKind === 'update' ? cfgVersion : '',
      });
      await adminBroadcastNotification(
        profile,
        users.map((u) => u.uid),
        {
          type: annKind === 'update' ? 'app_update' : 'announcement',
          title: annTitle,
          message: annBody,
        }
      );
      setAnnTitle('');
      setAnnBody('');
      await refreshAppMeta();
      showToast('Announcement & notifications sent!', 'success');
    } catch {
      showToast('Could not publish announcement.', 'error');
    }
  };

  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#0A3EC2] text-white">
            <LayoutDashboard className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0C1B3A] dark:text-white">
              Admin Control Center
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Exclusive administrative governance · Verified Blue Tick · Moderation · App Releases
            </p>
          </div>
        </div>
        <button
          onClick={loadAdminData}
          className="px-3.5 py-2 rounded-xl border border-blue-200 dark:border-blue-800 text-xs font-semibold text-[#0A3EC2] dark:text-blue-300 inline-flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Analytics KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Registered Accounts</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[#0C1B3A] dark:text-white">
            {users.length}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Blue Verified Accounts</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[#0A3EC2] dark:text-blue-400">
            {users.filter((u) => u.isVerified).length}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Published Posts &amp; Notices</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[#0C1B3A] dark:text-white">
            {posts.filter((p) => !p.isDraft).length}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Open Moderation Reports</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-rose-600">
            {openReportsCount}
          </div>
        </div>
      </div>

      {/* Admin Sub-Nav */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {([
          { id: 'users', label: 'Users & Blue Tick', icon: Users },
          { id: 'content', label: 'Posts & Notices', icon: Eye },
          { id: 'reports', label: `Reports (${openReportsCount})`, icon: Flag },
          { id: 'branding', label: 'Branding & Categories', icon: Palette },
          { id: 'updates', label: 'Updates & Broadcasts', icon: Bell },
        ] as const).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                tab === item.id
                  ? 'bg-[#0A3EC2] text-white'
                  : 'bg-white dark:bg-[#0F1E3E] text-slate-600 dark:text-slate-300 border border-blue-100 dark:border-blue-900/50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Users & Admin-Only Blue Tick Management */}
      {tab === 'users' && (
        <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 divide-y divide-slate-100 dark:divide-slate-800">
          {users.map((u) => (
            <div key={u.uid} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar src={u.avatarUrl} name={u.fullName} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-sm text-[#0C1B3A] dark:text-white truncate">
                      {u.fullName}
                    </span>
                    {u.isVerified && <VerifiedBadge size="sm" />}
                  </div>
                  <div className="text-xs text-slate-500">
                    @{u.username} · {u.status} · {u.postsCount} posts
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleToggleBlueTick(u)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    u.isVerified
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-[#0A3EC2] dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                      : 'bg-[#0A3EC2] text-white hover:bg-[#08329E]'
                  }`}
                >
                  <BadgeCheck className="w-3.5 h-3.5" />
                  {u.isVerified ? 'Remove Blue Tick' : 'Grant Blue Tick'}
                </button>
                <button
                  onClick={() => handleToggleSuspend(u)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    u.status === 'active'
                      ? 'border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950/40'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {u.status === 'active' ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                  {u.status === 'active' ? 'Suspend' : 'Restore'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Content & Notice Board Moderation */}
      {tab === 'content' && (
        <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 divide-y divide-slate-100 dark:divide-slate-800">
          {posts.map((p) => (
            <div key={p.id} className="p-4 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-xs text-slate-500">
                  {p.authorName} (@{p.authorUsername}) · {p.category}
                  {p.isNotice ? ' · Notice Board' : ''}
                  {p.isModeratedHidden ? ' · HIDDEN' : ''}
                </div>
                <div className="font-bold text-sm text-[#0C1B3A] dark:text-white mt-0.5">
                  {p.title || '(Untitled)'}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                  {p.content}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={async () => {
                    const next = !p.isModeratedHidden;
                    await adminSetPostVisibility(p.id, next);
                    setPosts((prev) =>
                      prev.map((item) =>
                        item.id === p.id ? { ...item, isModeratedHidden: next } : item
                      )
                    );
                    showToast(next ? 'Post hidden from feed.' : 'Post restored.', 'info');
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1"
                >
                  {p.isModeratedHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {p.isModeratedHidden ? 'Restore' : 'Hide'}
                </button>
                <button
                  onClick={async () => {
                    await adminDeletePost(p);
                    setPosts((prev) => prev.filter((item) => item.id !== p.id));
                    showToast('Post deleted permanently.', 'info');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reports Queue */}
      {tab === 'reports' && (
        <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 divide-y divide-slate-100 dark:divide-slate-800">
          {reports.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No reports filed.</p>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                    {r.targetType.toUpperCase()} · {r.reason} · Status: {r.status}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{r.details || 'No extra details'}</p>
                </div>
                {r.status === 'open' && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        await adminResolveReport(r.id, 'resolved');
                        setReports((prev) =>
                          prev.map((item) => (item.id === r.id ? { ...item, status: 'resolved' } : item))
                        );
                        showToast('Report marked resolved.', 'success');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                    </button>
                    <button
                      onClick={async () => {
                        await adminResolveReport(r.id, 'dismissed');
                        setReports((prev) =>
                          prev.map((item) => (item.id === r.id ? { ...item, status: 'dismissed' } : item))
                        );
                        showToast('Report dismissed.', 'info');
                      }}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Branding, Categories & App Version Configuration */}
      {tab === 'branding' && (
        <form
          onSubmit={handleSaveConfig}
          className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-5 space-y-4 text-xs"
        >
          <h3 className="text-sm font-bold text-[#0C1B3A] dark:text-white">
            Core Branding, Categories &amp; Release Metadata
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              Official App Name
              <input
                type="text"
                value={cfgName}
                onChange={(e) => setCfgName(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226]"
              />
            </label>
            <label className="block">
              Tagline
              <input
                type="text"
                value={cfgTagline}
                onChange={(e) => setCfgTagline(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226]"
              />
            </label>
            <label className="block">
              Official Logo Path / Upload
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={cfgLogo}
                  onChange={(e) => setCfgLogo(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226]"
                />
                <label className="cursor-pointer px-3 py-2 rounded-xl border border-blue-200 dark:border-blue-800 text-[#0A3EC2] dark:text-blue-300 font-semibold">
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const ref = await uploadImageFile(f, profile.uid, 512);
                        setCfgLogo(ref);
                      }
                    }}
                  />
                </label>
              </div>
            </label>
            <label className="block">
              Primary Theme Color
              <input
                type="color"
                value={cfgColor}
                onChange={(e) => setCfgColor(e.target.value)}
                className="mt-1 w-full h-9 rounded-xl cursor-pointer"
              />
            </label>
          </div>

          <label className="block">
            Feed Categories (comma-separated)
            <input
              type="text"
              value={cfgCategories}
              onChange={(e) => setCfgCategories(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              Published App Version (e.g., 1.1.0)
              <input
                type="text"
                value={cfgVersion}
                onChange={(e) => setCfgVersion(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226]"
              />
            </label>
            <label className="flex items-center gap-2 pt-5">
              <input
                type="checkbox"
                checked={cfgMandatory}
                onChange={(e) => setCfgMandatory(e.target.checked)}
              />
              <span>Require Update Banner</span>
            </label>
          </div>

          <label className="block">
            What&apos;s New / Release Notes
            <textarea
              value={cfgNotes}
              onChange={(e) => setCfgNotes(e.target.value)}
              rows={2}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226]"
            />
          </label>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#0A3EC2] text-white font-semibold hover:bg-[#08329E]"
          >
            Save App Configuration
          </button>
        </form>
      )}

      {/* Broadcast Announcements & Update Notices */}
      {tab === 'updates' && (
        <div className="space-y-4">
          <form
            onSubmit={handleBroadcast}
            className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-[#0C1B3A] dark:text-white">
              Publish Global Announcement or App Update Alert
            </h3>
            <div className="flex gap-2">
              {(['announcement', 'update'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setAnnKind(k)}
                  className={`px-3 py-1.5 rounded-xl font-semibold capitalize ${
                    annKind === k
                      ? 'bg-[#0A3EC2] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {k === 'update' ? 'App Update Notice' : 'General Announcement'}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Announcement Headline..."
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-sm"
            />
            <textarea
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              rows={3}
              placeholder="Message to all Lafzon Ka Safar users..."
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-sm"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#0A3EC2] text-white font-semibold hover:bg-[#08329E]"
            >
              Broadcast to All Users
            </button>
          </form>

          <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/50 divide-y divide-slate-100 dark:divide-slate-800">
            {announcements.map((a) => (
              <div key={a.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm text-[#0C1B3A] dark:text-white">
                    {a.title}
                  </div>
                  <div className="text-xs text-slate-500">{a.body}</div>
                </div>
                <button
                  onClick={async () => {
                    await adminDeactivateAnnouncement(a.id);
                    await refreshAppMeta();
                    showToast('Announcement archived.', 'info');
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  Archive
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
