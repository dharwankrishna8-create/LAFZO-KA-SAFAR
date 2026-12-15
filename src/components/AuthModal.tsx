import React, { useState } from 'react';
import { CheckCircle2, Lock, Mail, RefreshCw, User as UserIcon, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OFFICIAL_LOGO_PATH } from '../types/app';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    setAuthModalOpen,
    firebaseUser,
    appConfig,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resendVerification,
    refreshEmailVerifiedStatus,
    logout,
  } = useApp();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!authModalOpen) return null;

  const needsVerification = Boolean(firebaseUser && !firebaseUser.emailVerified);

  const handleGoogle = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else {
        if (!name.trim()) throw new Error('Please enter your full name.');
        await registerWithEmail(name, email, password);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication error.';
      if (msg.includes('operation-not-allowed')) {
        setErrorMsg(
          'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Please use Google Sign-In below or enable Email/Password in Firebase Console.'
        );
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#061333]/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900/60 p-6 sm:p-8 shadow-2xl">
        <button
          onClick={() => setAuthModalOpen(false)}
          aria-label="Close login modal"
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <img
            src={appConfig.logoUrl || OFFICIAL_LOGO_PATH}
            alt="Lafzon Ka Safar"
            className="w-12 h-12 rounded-xl object-cover shadow-sm"
          />
          <div>
            <h2 className="text-xl font-bold text-[#0C1B3A] dark:text-white font-literary">
              {appConfig.appName}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-300">{appConfig.tagline}</p>
          </div>
        </div>

        {needsVerification ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 p-4 text-sm text-slate-700 dark:text-slate-200">
              <div className="flex items-center gap-2 font-semibold text-[#0A3EC2] dark:text-blue-300 mb-1">
                <CheckCircle2 className="w-4 h-4" />
                Verify your email address
              </div>
              We sent a verification link to <strong>{firebaseUser?.email}</strong>. Click the link
              in your inbox, then press refresh below.
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => refreshEmailVerifiedStatus()}
                className="w-full py-2.5 rounded-xl bg-[#0A3EC2] text-white text-sm font-semibold hover:bg-[#08329E] flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                I&apos;ve Verified — Continue
              </button>
              <button
                onClick={() => resendVerification()}
                className="w-full py-2.5 rounded-xl border border-blue-200 dark:border-blue-800 text-[#0A3EC2] dark:text-blue-300 text-sm font-medium hover:bg-blue-50 dark:hover:bg-blue-950/40"
              >
                Resend Verification Email
              </button>
              <button
                onClick={() => logout()}
                className="w-full py-2 text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400"
              >
                Sign out and switch account
              </button>
            </div>
          </div>
        ) : (
          <>
            <button
              onClick={handleGoogle}
              disabled={busy}
              className="w-full py-3 px-4 rounded-xl bg-[#0A3EC2] text-white font-semibold text-sm hover:bg-[#08329E] transition-colors flex items-center justify-center gap-2.5 shadow-sm disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              <span className="text-xs text-slate-400">or use email</span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>

            <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1 mb-4">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#0F1E3E] text-[#0A3EC2] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg('');
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'register'
                    ? 'bg-white dark:bg-[#0F1E3E] text-[#0A3EC2] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="कृष्णा धरवान / Krishna"
                      required
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0A3EC2]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0A3EC2]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    minLength={6}
                    required
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#081226] text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0A3EC2]"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 p-3 text-xs text-red-700 dark:text-red-300">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl border border-[#0A3EC2] text-[#0A3EC2] dark:text-blue-300 dark:border-blue-500 font-semibold text-sm hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors disabled:opacity-60"
              >
                {busy
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In with Email'
                    : 'Register with Email'}
              </button>
            </form>

            <p className="mt-4 text-[11px] text-slate-500 dark:text-slate-400 text-center">
              Your session stays securely signed in across restarts until you manually log out.
            </p>
          </>
        )}
      </div>
    </div>
  );
};
