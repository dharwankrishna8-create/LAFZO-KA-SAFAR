import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import { registerSW } from 'virtual:pwa-register';
import { auth, db, googleProvider } from '../lib/firebase';
import {
  DEFAULT_APP_CONFIG,
  ensureUserProfile,
  fetchActiveAnnouncements,
  fetchAppConfig,
  fetchFollowingIds,
  fetchMyNotifications,
  fetchSavedPostIds,
} from '../lib/firestoreApi';
import {
  APP_VERSION,
  type AppAnnouncement,
  type AppConfig,
  type AppNotification,
  type NavTab,
  type Post,
  type UserPrivateInfo,
  type UserProfile,
} from '../types/app';

interface ToastState {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface AppContextValue {
  firebaseUser: User | null;
  authReady: boolean;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  isAdmin: boolean;
  appConfig: AppConfig;
  announcements: AppAnnouncement[];
  darkMode: boolean;
  toggleDarkMode: () => void;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  viewingUserId: string | null;
  openUserProfile: (uid: string) => void;
  editingPost: Post | null;
  openEditorWithPost: (post: Post | null) => void;
  savedPostIds: string[];
  setSavedPostIds: React.Dispatch<React.SetStateAction<string[]>>;
  followingIds: string[];
  setFollowingIds: React.Dispatch<React.SetStateAction<string[]>>;
  notifications: AppNotification[];
  refreshNotifications: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshAppMeta: () => Promise<void>;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  toast: ToastState | null;
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshEmailVerifiedStatus: () => Promise<boolean>;
  logout: () => Promise<void>;
  deleteMyAccount: () => Promise<void>;
  swNeedsRefresh: boolean;
  applyAppUpdate: () => void;
  hasRemoteUpdate: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [appConfig, setAppConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [announcements, setAnnouncements] = useState<AppAnnouncement[]>([]);
  const [activeTab, setActiveTabState] = useState<NavTab>('home');
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [savedPostIds, setSavedPostIds] = useState<string[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [swNeedsRefresh, setSwNeedsRefresh] = useState(false);
  const [updateSWFn, setUpdateSWFn] = useState<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const hydrationInFlightRef = useRef<{ uid: string; promise: Promise<void> } | null>(null);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('lks_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('lks_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('lks_theme', 'light');
    }
  }, [darkMode]);

  // Register PWA Service Worker with auto-update callback
  useEffect(() => {
    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          setSwNeedsRefresh(true);
        },
        onOfflineReady() {
          // App cached cleanly for offline reading
        },
      });
      setUpdateSWFn(() => updateSW);
    } catch {
      // Service worker registration skipped if unsupported
    }
  }, []);

  const showToast = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3800);
  }, []);

  const refreshAppMeta = useCallback(async () => {
    try {
      const [cfg, anns] = await Promise.all([fetchAppConfig(), fetchActiveAnnouncements()]);
      setAppConfig(cfg);
      setAnnouncements(anns);
    } catch {
      // Non-fatal fallback to defaults
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const list = await fetchMyNotifications(auth.currentUser.uid);
      setNotifications(list);
    } catch {
      // Ignore if unverified or offline
    }
  }, []);

  const hydrateUser = useCallback(async (user: User | null) => {
    if (!user) {
      hydrationInFlightRef.current = null;
      setProfile(null);
      setPrivateInfo(null);
      setIsAdmin(false);
      setSavedPostIds([]);
      setFollowingIds([]);
      setNotifications([]);
      return;
    }

    if (!user.emailVerified) {
      setProfile(null);
      setPrivateInfo(null);
      setIsAdmin(false);
      return;
    }

    if (hydrationInFlightRef.current?.uid === user.uid) {
      return hydrationInFlightRef.current.promise;
    }

    const promise = (async () => {
      try {
        const res = await ensureUserProfile(user);
        setProfile(res.profile);
        setPrivateInfo(res.privateInfo);
        setIsAdmin(res.isAdmin);
        const [saved, following, notifs] = await Promise.all([
          fetchSavedPostIds(user.uid),
          fetchFollowingIds(user.uid),
          fetchMyNotifications(user.uid),
        ]);
        setSavedPostIds(saved);
        setFollowingIds(following);
        setNotifications(notifs);
      } catch (err) {
        console.error('Profile hydration error:', err);
      } finally {
        if (hydrationInFlightRef.current?.uid === user.uid) {
          hydrationInFlightRef.current = null;
        }
      }
    })();

    hydrationInFlightRef.current = { uid: user.uid, promise };
    return promise;
  }, []);

  useEffect(() => {
    refreshAppMeta();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      await hydrateUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, [hydrateUser, refreshAppMeta]);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await hydrateUser(auth.currentUser);
    }
  }, [hydrateUser]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const setActiveTab = useCallback((tab: NavTab) => {
    if (tab === 'profile') {
      setViewingUserId(auth.currentUser?.uid || null);
    }
    if (tab !== 'write') {
      setEditingPost(null);
    }
    setActiveTabState(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openUserProfile = useCallback((uid: string) => {
    setViewingUserId(uid);
    setActiveTabState('profile');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openEditorWithPost = useCallback((post: Post | null) => {
    setEditingPost(post);
    setActiveTabState('write');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    await hydrateUser(result.user);
    setAuthModalOpen(false);
    showToast('लफ़्ज़ों का सफ़र में आपका स्वागत है!', 'success');
  }, [hydrateUser, showToast]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        showToast('Please verify your email address to unlock writing & social actions.', 'info');
      } else {
        await hydrateUser(cred.user);
        setAuthModalOpen(false);
        showToast('Signed in successfully.', 'success');
      }
    },
    [hydrateUser, showToast]
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await sendEmailVerification(cred.user);
      showToast('Account created! Please click the verification link sent to your email.', 'success');
    },
    [showToast]
  );

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    showToast('Verification email resent. Check your inbox.', 'success');
  }, [showToast]);

  const refreshEmailVerifiedStatus = useCallback(async () => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    if (auth.currentUser.emailVerified) {
      await hydrateUser(auth.currentUser);
      setAuthModalOpen(false);
      showToast('Email verified! Welcome to Lafzon Ka Safar.', 'success');
      return true;
    }
    showToast('Email is not verified yet. Please check your inbox.', 'info');
    return false;
  }, [hydrateUser, showToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setPrivateInfo(null);
    setIsAdmin(false);
    setSavedPostIds([]);
    setFollowingIds([]);
    setNotifications([]);
    setActiveTabState('home');
    showToast('Logged out successfully.', 'info');
  }, [showToast]);

  const deleteMyAccount = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) return;
    if (profile?.username) {
      await deleteDoc(doc(db, 'usernames', profile.username)).catch(() => {});
    }
    await deleteDoc(doc(db, 'users', user.uid, 'private', 'info')).catch(() => {});
    await deleteDoc(doc(db, 'users', user.uid)).catch(() => {});
    await deleteUser(user);
    setProfile(null);
    setPrivateInfo(null);
    setActiveTabState('home');
    showToast('Your account has been permanently deleted.', 'info');
  }, [profile, showToast]);

  const applyAppUpdate = useCallback(() => {
    if (updateSWFn) {
      updateSWFn(true);
    } else {
      window.location.reload();
    }
  }, [updateSWFn]);

  const hasRemoteUpdate =
    swNeedsRefresh || (appConfig.currentVersion !== APP_VERSION && Boolean(appConfig.currentVersion));

  return (
    <AppContext.Provider
      value={{
        firebaseUser,
        authReady,
        profile,
        privateInfo,
        isAdmin,
        appConfig,
        announcements,
        darkMode,
        toggleDarkMode,
        activeTab,
        setActiveTab,
        viewingUserId,
        openUserProfile,
        editingPost,
        openEditorWithPost,
        savedPostIds,
        setSavedPostIds,
        followingIds,
        setFollowingIds,
        notifications,
        refreshNotifications,
        refreshProfile,
        refreshAppMeta,
        authModalOpen,
        setAuthModalOpen,
        toast,
        showToast,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resendVerification,
        refreshEmailVerifiedStatus,
        logout,
        deleteMyAccount,
        swNeedsRefresh,
        applyAppUpdate,
        hasRemoteUpdate,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
