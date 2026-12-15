import React from 'react';
import {
  Bell,
  Feather,
  Home,
  LayoutDashboard,
  Moon,
  Palette,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthModal } from './components/AuthModal';
import {
  AppUpdateBanner,
  MediaImage,
  OfflineIndicator,
  PWAInstallButton,
  UserAvatar,
  VerifiedBadge,
} from './components/CommonUI';
import { HomeFeed } from './components/HomeFeed';
import { WriteStudio } from './components/WriteStudio';
import { NoticeBoardStudio } from './components/NoticeBoardStudio';
import { ProfileView } from './components/ProfileView';
import { NotificationsView, SearchView, SettingsView } from './components/SecondaryViews';
import { AdminDashboard } from './components/AdminDashboard';
import { OFFICIAL_LOGO_PATH, type NavTab } from './types/app';

const ShellContent: React.FC = () => {
  const {
    authReady,
    profile,
    isAdmin,
    appConfig,
    darkMode,
    toggleDarkMode,
    activeTab,
    setActiveTab,
    notifications,
    setAuthModalOpen,
    toast,
  } = useApp();

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const primaryTabs: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'following', label: 'Following', icon: Users },
    { id: 'write', label: 'Write', icon: Feather },
    { id: 'notice', label: 'Notice Board', icon: Palette },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const secondaryTabs: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'search', label: 'Search', icon: Search },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#081226] text-slate-900 dark:text-slate-100 transition-colors">
      <AppUpdateBanner />

      {/* Top Navigation Bar (Strict 3-zone, single-line, compact height) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#0B1733]/95 backdrop-blur-md border-b border-blue-100/80 dark:border-blue-900/50">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Official Logo + Brand Wordmark */}
          <button
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-[#0A3EC2] rounded-lg"
          >
            <MediaImage
              src={appConfig.logoUrl || OFFICIAL_LOGO_PATH}
              alt="Lafzon Ka Safar Logo"
              className="w-8 h-8 rounded-lg object-cover shadow-xs"
            />
            <span className="text-base sm:text-lg font-bold tracking-tight text-[#0A3EC2] dark:text-white font-literary whitespace-nowrap">
              {appConfig.appName}
            </span>
          </button>

          {/* Zone 2: Clean Desktop Primary Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            {primaryTabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  activeTab === t.id
                    ? 'text-[#0A3EC2] dark:text-blue-300 border-[#0A3EC2] dark:border-blue-400 font-semibold'
                    : 'border-transparent hover:text-[#0C1B3A] dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary Action & Compact Mobile Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setActiveTab('search')}
              aria-label="Search"
              className="md:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/60"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              onClick={() => setActiveTab('notifications')}
              aria-label="Notifications"
              className="md:hidden relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/60"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#0A3EC2] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              aria-label="Settings"
              className="md:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/60"
            >
              <Settings className="w-5 h-5" />
            </button>

            {isAdmin && (
              <button
                onClick={() => setActiveTab('admin')}
                aria-label="Admin Dashboard"
                className="md:hidden p-2 rounded-xl text-[#0A3EC2] dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60"
              >
                <LayoutDashboard className="w-5 h-5" />
              </button>
            )}

            {!authReady ? (
              <div className="w-20 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ) : profile ? (
              <button
                onClick={() => setActiveTab('profile')}
                className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-blue-100 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors whitespace-nowrap shrink-0"
              >
                <UserAvatar src={profile.avatarUrl} name={profile.fullName} size="xs" />
                <span className="hidden sm:inline text-xs font-semibold text-[#0C1B3A] dark:text-white max-w-[120px] truncate">
                  {profile.fullName}
                </span>
                {profile.isVerified && <VerifiedBadge size="sm" />}
              </button>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-[#0A3EC2] text-white text-xs font-semibold hover:bg-[#08329E] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Responsive Workspace */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6 pb-24 md:pb-8 flex gap-6">
        {/* Desktop Left Sidebar */}
        <aside className="hidden md:flex flex-col w-56 lg:w-60 shrink-0 space-y-5">
          <div className="sticky top-20 space-y-4">
            <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100/80 dark:border-blue-900/50 p-3 space-y-1">
              {primaryTabs.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0A3EC2] text-white font-semibold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}

              <div className="my-2 border-t border-slate-100 dark:border-slate-800" />

              {secondaryTabs.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0A3EC2] text-white font-semibold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{t.label}</span>
                    </span>
                    {t.badge ? (
                      <span
                        className={`text-xs font-bold tabular-nums ${
                          active ? 'text-white' : 'text-[#0A3EC2] dark:text-blue-300'
                        }`}
                      >
                        {t.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}

              {isAdmin && (
                <>
                  <div className="my-2 border-t border-slate-100 dark:border-slate-800" />
                  <button
                    onClick={() => setActiveTab('admin')}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                      activeTab === 'admin'
                        ? 'bg-[#0A3EC2] text-white'
                        : 'text-[#0A3EC2] dark:text-blue-300 bg-blue-50/70 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-950/70'
                    }`}
                  >
                    <LayoutDashboard className="w-4 h-4 shrink-0" />
                    <span>Admin Dashboard</span>
                  </button>
                </>
              )}
            </div>

            {/* Reading Mode & Install Controls */}
            <div className="rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100/80 dark:border-blue-900/50 p-3.5 space-y-2.5">
              <button
                onClick={toggleDarkMode}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#0A3EC2]" />}
                  {darkMode ? 'Light Reading Mode' : 'Dark Reading Mode'}
                </span>
              </button>
              <PWAInstallButton compact />
              <div className="px-3 pt-1 flex items-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Verified Literary Community</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Active View Content */}
        <main className="flex-1 min-w-0">
          {activeTab === 'home' && <HomeFeed mode="home" />}
          {activeTab === 'following' && <HomeFeed mode="following" />}
          {activeTab === 'write' && <WriteStudio />}
          {activeTab === 'notice' && <NoticeBoardStudio />}
          {activeTab === 'profile' && <ProfileView />}
          {activeTab === 'notifications' && <NotificationsView />}
          {activeTab === 'search' && <SearchView />}
          {activeTab === 'settings' && <SettingsView />}
          {activeTab === 'admin' && <AdminDashboard />}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (5 Tabs, Compact <= 62px height) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 h-[62px] bg-white/95 dark:bg-[#0B1733]/95 backdrop-blur-md border-t border-blue-100 dark:border-blue-900/60 grid grid-cols-5 items-center px-1">
        {primaryTabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                active
                  ? 'text-[#0A3EC2] dark:text-blue-300 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none truncate max-w-[64px]">
                {t.id === 'notice' ? 'Notices' : t.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Quick Settings / Admin Floating Strip? No — clean Settings access in Profile or Top Bar? Let's add a compact Settings + Admin pill link inside Profile/Mobile header! Wait: let's add Settings button in Mobile Header right next to Notifications so Mobile users can reach Settings & Admin easily! */}
      <AuthModal />
      <OfflineIndicator />

      {toast && (
        <div
          className={`fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm rounded-xl px-4 py-3 text-xs sm:text-sm font-medium text-white shadow-lg transition-transform ${
            toast.tone === 'error'
              ? 'bg-rose-600'
              : toast.tone === 'success'
                ? 'bg-[#0A3EC2]'
                : 'bg-slate-900 dark:bg-blue-900'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <ShellContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
