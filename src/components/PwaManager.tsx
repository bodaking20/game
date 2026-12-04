import React, { useEffect, useRef, useState } from 'react';
import { Download, RefreshCw, WifiOff, X } from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={() => {
          void install();
        }}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#174837] hover:bg-[#1e5c47] border border-[#d49b38]/70 text-[#fde68a] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'px-3 py-2 text-xs min-h-[38px]' : 'px-4 py-3 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>ثبّت اللعبة على الموبايل</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-ios-install-btn"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2a1d15] hover:bg-[#3a281d] border border-[#d49b38]/55 text-[#fde68a] font-bold transition-colors cursor-pointer whitespace-nowrap ${
            compact ? 'px-3 py-2 text-xs min-h-[38px]' : 'px-4 py-3 text-sm min-h-[44px]'
          }`}
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>تثبيت على الآيفون</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="طريقة تثبيت قهوة المعلم على الآيفون"
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-[#221711] border border-[#d49b38]/60 p-5 text-right shadow-2xl space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-[#fde68a]">تثبيت على الشاشة الرئيسية</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق"
                  className="w-8 h-8 rounded-lg bg-[#2e2018] flex items-center justify-center text-[#f5ebd8] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#e7d6bd] leading-relaxed">
                ١. اضغط زر <strong>المشاركة (Share)</strong> أسفل متصفح Safari.
                <br />
                ٢. اختار <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
                <br />
                ٣. اضغط <strong>إضافة (Add)</strong> وهتشتغل معاك أوفلاين زي التطبيق!
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[40px] rounded-lg bg-[#d49b38] text-[#1a110b] text-xs font-extrabold cursor-pointer"
              >
                تمام فهمت
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

/**
 * Registers the versioned Service Worker, checks for new GitHub Pages deploys automatically
 * on startup + tab focus + every 5 minutes, and shows an in-app "فيه تحديث جديد" banner.
 */
export const PwaUpdateBanner: React.FC = () => {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [updating, setUpdating] = useState(false);
  const updateSwRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let registrationRef: ServiceWorkerRegistration | undefined;
    let intervalId: number | undefined;

    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedRefresh(true);
      },
      onRegisteredSW(_swUrl, registration) {
        registrationRef = registration;
        if (registration) {
          intervalId = window.setInterval(() => {
            void registration.update();
          }, 5 * 60 * 1000);
        }
      },
    });

    updateSwRef.current = updateSW;

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && registrationRef) {
        void registrationRef.update();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (intervalId) window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="pwa-update-banner"
      className="fixed top-[max(0.75rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[80] w-[calc(100%-1.5rem)] max-w-md rounded-xl bg-[#174837]/95 border-2 border-[#d49b38] px-3.5 py-2.5 shadow-[0_14px_36px_rgba(0,0,0,0.75)] flex items-center justify-between gap-2.5"
    >
      <div className="min-w-0 text-right">
        <div className="text-xs font-extrabold text-[#fde68a]">فيه تحديث جديد للعبة!</div>
        <p className="text-[11px] text-[#ecfdf5] leading-snug">
          اضغط تحديث عشان تنزّل آخر إصدار من قهوة المعلم فوراً.
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          data-testid="pwa-update-now-btn"
          disabled={updating}
          onClick={() => {
            setUpdating(true);
            void updateSwRef.current?.(true);
          }}
          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#d49b38] hover:bg-[#e5ad48] text-[#1a110b] text-xs font-extrabold flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${updating ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{updating ? 'بيحدّث...' : 'تحديث الآن'}</span>
        </button>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          aria-label="تأجيل التحديث"
          className="w-8 h-8 rounded-lg bg-[#113529] hover:bg-[#1a4d3c] flex items-center justify-center text-[#d1fae5] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="pwa-offline-indicator"
      className="fixed bottom-16 sm:bottom-5 left-3 z-[65] flex items-center gap-1.5 rounded-lg bg-[#5c2c0e]/95 border border-[#fbbf24]/70 px-3 py-1.5 text-[11px] font-extrabold text-[#fef3c7] shadow-lg pointer-events-none"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
      <span>وضع أوفلاين — اللعب شغال والحفظ محفوظ على جهازك</span>
    </div>
  );
};
