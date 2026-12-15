import React, { useEffect, useState } from 'react';
import { BadgeCheck, Download, RefreshCw, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { getCachedMedia, resolveMediaUrl } from '../lib/media';
import { useApp } from '../context/AppContext';

export const VerifiedBadge: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'sm' }) => {
  const dim = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <span title="Verified by Lafzon Ka Safar Admin" className="inline-flex items-center shrink-0">
      <BadgeCheck className={`${dim} text-[#0A3EC2] dark:text-blue-400 fill-[#0A3EC2]/10`} />
    </span>
  );
};

export const MediaImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  fallbackText?: string;
}> = ({ src, alt, className = '', fallbackText }) => {
  const [resolved, setResolved] = useState<string>(() => getCachedMedia(src) || '');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    if (!src) {
      setResolved('');
      return;
    }
    const cached = getCachedMedia(src);
    if (cached) {
      setResolved(cached);
      return;
    }
    resolveMediaUrl(src).then((url) => {
      if (active) setResolved(url);
    });
    return () => {
      active = false;
    };
  }, [src]);

  if (!resolved || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-950 dark:to-slate-900 text-[#0A3EC2] dark:text-blue-300 font-semibold select-none ${className}`}
        aria-label={alt}
      >
        <span className="text-sm truncate px-2">{fallbackText || alt.slice(0, 2).toUpperCase()}</span>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const UserAvatar: React.FC<{
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}> = ({ src, name, size = 'md', className = '' }) => {
  const sizeMap = {
    xs: 'w-6 h-6 text-[11px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-24 h-24 text-2xl',
  };
  const initials = (name || 'L')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  if (!src) {
    return (
      <div
        className={`${sizeMap[size]} rounded-full bg-[#0A3EC2] text-white font-semibold flex items-center justify-center shrink-0 select-none ${className}`}
      >
        {initials || 'L'}
      </div>
    );
  }

  return (
    <MediaImage
      src={src}
      alt={name}
      fallbackText={initials}
      className={`${sizeMap[size]} rounded-full object-cover shrink-0 ${className}`}
    />
  );
};

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`inline-flex items-center gap-2 rounded-xl bg-[#0A3EC2] text-white font-medium hover:bg-[#08329E] transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
        }`}
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 px-3 py-1.5 text-xs font-medium text-[#0A3EC2] dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Add to Home
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0F1E3E] border border-blue-100 dark:border-blue-900 p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Install Lafzon Ka Safar
                </h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#0A3EC2] py-2.5 text-sm font-medium text-white hover:bg-[#08329E]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline Mode — Cached content active</span>
    </div>
  );
};

export const AppUpdateBanner: React.FC = () => {
  const { hasRemoteUpdate, appConfig, applyAppUpdate } = useApp();
  const [dismissed, setDismissed] = useState(false);

  if (!hasRemoteUpdate || dismissed) return null;

  return (
    <div className="bg-[#0A3EC2] text-white px-4 py-2.5 text-xs sm:text-sm flex items-center justify-between gap-3">
      <div className="min-w-0 flex-1">
        <span className="font-semibold">Update Available (v{appConfig.currentVersion})</span>
        {appConfig.releaseNotes && (
          <span className="ml-2 text-blue-100 truncate hidden sm:inline">
            · {appConfig.releaseNotes}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={applyAppUpdate}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white text-[#0A3EC2] font-semibold text-xs hover:bg-blue-50 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Update Now
        </button>
        {!appConfig.updateRequired && (
          <button
            onClick={() => setDismissed(true)}
            aria-label="Dismiss update notice"
            className="p-1 text-blue-100 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
