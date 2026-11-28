"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Download,
  X,
  Share2,
  PlusSquare,
  WifiOff,
  CheckCircle2,
  Sparkles,
  RefreshCw,
} from "lucide-react";

const VERSION_STORAGE_KEY = "gharhisab_pwa_build_version";

export function PwaRegistrar() {
  const queryClient = useQueryClient();
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [showOnlineToast, setShowOnlineToast] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  // PWA update state
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const latestVersionRef = useRef<string | null>(null);

  const bannerTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isDismissedRef = useRef<boolean>(false);

  const checkIfDismissed = useCallback(() => {
    if (isDismissedRef.current) return true;

    try {
      if (typeof window === "undefined") return false;
      if (localStorage.getItem("pwa_installed") === "true") return true;

      if (sessionStorage.getItem("pwa_install_dismissed") === "true") {
        isDismissedRef.current = true;
        return true;
      }

      const lastDismissed = localStorage.getItem("pwa_install_dismissed");
      if (lastDismissed) {
        const dismissedTimestamp = parseInt(lastDismissed, 10);
        if (!isNaN(dismissedTimestamp)) {
          const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
          if (Date.now() - dismissedTimestamp < thirtyDaysMs) {
            isDismissedRef.current = true;
            return true;
          }
        }
      }
    } catch {
      return isDismissedRef.current;
    }

    return false;
  }, []);

  const clearBannerTimer = () => {
    if (bannerTimerRef.current) {
      clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
  };

  // Apply update: clear caches, tell SW to skipWaiting, persist new build version, and reload
  const applyPwaUpdate = useCallback(async () => {
    setIsUpdating(true);
    try {
      if (latestVersionRef.current) {
        localStorage.setItem(VERSION_STORAGE_KEY, latestVersionRef.current);
      }

      // Clear Cache Storage so stale bundles or responses are purged
      if (typeof window !== "undefined" && "caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }

      // Tell waiting or active SW to skip waiting & clear caches
      if (waitingWorkerRef.current) {
        waitingWorkerRef.current.postMessage({ type: "SKIP_WAITING" });
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
          regs.map(async (reg) => {
            reg.waiting?.postMessage({ type: "SKIP_WAITING" });
            reg.active?.postMessage({ type: "CLEAR_CACHES" });
            await reg.update().catch(() => {});
          })
        );
      }

      queryClient.clear();
    } catch (err) {
      console.warn("[PWA] Error while applying update:", err);
    } finally {
      window.location.reload();
    }
  }, [queryClient]);

  // Check server build version and Service Worker updates
  const checkServerVersion = useCallback(async () => {
    if (typeof window === "undefined" || !navigator.onLine) return;

    try {
      // Also trigger SW script byte-diff check if registered
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          reg.update().catch(() => {});
          if (reg.waiting) {
            waitingWorkerRef.current = reg.waiting;
            setUpdateAvailable(true);
          }
        }
      }

      const res = await fetch(`/api/pwa-version?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      const serverVersion = String(data?.version || "");
      if (!serverVersion) return;

      latestVersionRef.current = serverVersion;
      const storedVersion = localStorage.getItem(VERSION_STORAGE_KEY);

      if (!storedVersion) {
        localStorage.setItem(VERSION_STORAGE_KEY, serverVersion);
      } else if (storedVersion !== serverVersion) {
        setUpdateAvailable(true);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let refreshing = false;

    // 1. Service Worker Registration & Auto-Update Detection
    if ("serviceWorker" in navigator) {
      const handleControllerChange = () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      };

      const handleSwMessage = (event: MessageEvent) => {
        if (event.data?.type === "SW_ACTIVATED") {
          queryClient.invalidateQueries();
        }
      };

      navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);
      navigator.serviceWorker.addEventListener("message", handleSwMessage);

      const registerSw = async () => {
        try {
          const registration = await navigator.serviceWorker.register(
            `/sw.js?v=${process.env.NEXT_PUBLIC_APP_VERSION || "v3"}`,
            { updateViaCache: "none" }
          );

          if (registration.waiting) {
            waitingWorkerRef.current = registration.waiting;
            setUpdateAvailable(true);
          }

          registration.onupdatefound = () => {
            const installingWorker = registration.installing;
            if (!installingWorker) return;
            installingWorker.onstatechange = () => {
              if (
                installingWorker.state === "installed" &&
                navigator.serviceWorker.controller
              ) {
                waitingWorkerRef.current = installingWorker;
                setUpdateAvailable(true);
              }
            };
          };
        } catch (error) {
          console.warn("[PWA] ServiceWorker registration failed:", error);
        }
      };

      registerSw();
    }

    // 2. Check server version on mount, on tab focus/visibility, and every 60 seconds
    checkServerVersion();
    const versionInterval = setInterval(checkServerVersion, 60 * 1000);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        checkServerVersion();
        queryClient.invalidateQueries();
      }
    };
    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    // 3. Standalone Mode Detection
    const checkStandalone = () => {
      const isStandaloneMode =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as any).standalone === true ||
        document.referrer.includes("android-app://");
      setIsStandalone(isStandaloneMode);
      return isStandaloneMode;
    };

    const standalone = checkStandalone();

    // 4. Online / Offline status monitoring
    setIsOffline(!navigator.onLine);
    const handleOnline = () => {
      setIsOffline(false);
      setShowOnlineToast(true);
      setTimeout(() => setShowOnlineToast(false), 4000);
      checkServerVersion();
      queryClient.invalidateQueries();
    };
    const handleOffline = () => {
      setIsOffline(true);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // 5. App Installed listener
    const handleAppInstalled = () => {
      clearBannerTimer();
      setShowInstallBanner(false);
      setShowIosGuide(false);
      isDismissedRef.current = true;
      try {
        localStorage.setItem("pwa_installed", "true");
      } catch {}
    };
    window.addEventListener("appinstalled", handleAppInstalled);

    // 6. Install Prompt Handling
    let handleBeforeInstallPrompt: ((e: Event) => void) | null = null;
    if (!standalone && !checkIfDismissed()) {
      const ua = window.navigator.userAgent.toLowerCase();
      const isIosDevice = /iphone|ipad|ipod/.test(ua) && !(window as any).MSStream;
      setIsIos(isIosDevice);

      handleBeforeInstallPrompt = (e: Event) => {
        e.preventDefault();
        setDeferredPrompt(e);

        if (checkIfDismissed()) return;

        clearBannerTimer();
        bannerTimerRef.current = setTimeout(() => {
          if (!checkIfDismissed()) {
            setShowInstallBanner(true);
          }
        }, 2500);
      };

      window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

      if (isIosDevice && !checkIfDismissed()) {
        clearBannerTimer();
        bannerTimerRef.current = setTimeout(() => {
          if (!checkIfDismissed()) {
            setShowInstallBanner(true);
          }
        }, 3500);
      }
    }

    return () => {
      clearBannerTimer();
      clearInterval(versionInterval);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("appinstalled", handleAppInstalled);
      if (handleBeforeInstallPrompt) {
        window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      }
    };
  }, [checkIfDismissed, checkServerVersion, queryClient]);

  const handleInstallClick = async () => {
    if (isIos) {
      setShowIosGuide(true);
      return;
    }

    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      isDismissedRef.current = true;
      try {
        localStorage.setItem("pwa_installed", "true");
      } catch {}
    } else {
      handleDismiss();
    }
    setDeferredPrompt(null);
    setShowInstallBanner(false);
  };

  const handleDismiss = () => {
    clearBannerTimer();
    isDismissedRef.current = true;
    setShowInstallBanner(false);
    setShowIosGuide(false);
    try {
      sessionStorage.setItem("pwa_install_dismissed", "true");
      localStorage.setItem("pwa_install_dismissed", Date.now().toString());
    } catch (e) {
      console.warn("[PWA] Unable to persist dismissal to storage:", e);
    }
  };

  return (
    <>
      {/* App Update Available Banner */}
      {updateAvailable && (
        <div className="fixed top-3 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-full sm:max-w-md z-50 animate-slide-down">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-sky-400/40 bg-slate-900/95 text-white px-4 py-3 shadow-2xl backdrop-blur-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400">
                <RefreshCw className={`h-4 w-4 ${isUpdating ? "animate-spin" : ""}`} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">
                  नयाँ अपडेट उपलब्ध छ (New Update Available)
                </p>
                <p className="text-[11px] text-slate-300 truncate">
                  Tap Update to load the latest app changes.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={isUpdating}
                onClick={applyPwaUpdate}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-sky-400 active:scale-95 transition cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isUpdating ? "animate-spin" : ""}`} />
                <span>{isUpdating ? "Updating..." : "Update Now"}</span>
              </button>
              <button
                type="button"
                onClick={() => setUpdateAvailable(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition"
                aria-label="Dismiss update notice"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Offline Status Floating Pill */}
      {isOffline && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-50 animate-bounce-short">
          <div className="flex items-center gap-2 rounded-full bg-slate-900/90 text-amber-400 border border-amber-500/30 px-4 py-1.5 text-xs font-semibold shadow-xl backdrop-blur-md">
            <WifiOff className="h-3.5 w-3.5 text-amber-400" />
            <span>अफलाइन मोड (Offline mode - showing cached data)</span>
          </div>
        </div>
      )}

      {/* Online Reconnected Toast */}
      {showOnlineToast && (
        <div className="fixed top-2 left-1/2 -translate-x-1/2 z-50 animate-slide-down">
          <div className="flex items-center gap-2 rounded-full bg-emerald-900/95 text-emerald-200 border border-emerald-500/30 px-4 py-1.5 text-xs font-semibold shadow-xl backdrop-blur-md">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>इन्टरनेट जडान भयो (Back online)</span>
          </div>
        </div>
      )}

      {/* Mobile App Install Prompt (Bottom sheet / floating card) */}
      {showInstallBanner && !isStandalone && (
        <div className="fixed bottom-20 sm:bottom-4 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-md z-50 animate-slide-up">
          <div className="relative rounded-2xl border border-indigo-200/90 bg-gradient-to-r from-white via-indigo-50/40 to-sky-50/50 p-4 shadow-2xl backdrop-blur-md ring-1 ring-black/5">
            <button
              onClick={handleDismiss}
              className="absolute top-2.5 right-2.5 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
              aria-label="Close install prompt"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-3">
              <div className="h-12 w-12 rounded-2xl p-1 shadow-md shadow-slate-200 shrink-0 flex items-center justify-center bg-white border border-slate-100">
                <img src="/icons/icon-192.png" alt="Ghar Hisaab" className="h-full w-full object-contain rounded-xl" />
              </div>

              <div className="flex-1 pr-4">
                <div className="flex items-center gap-1.5">
                  <h4 className="text-sm font-bold text-slate-900">Ghar Hisaab App</h4>
                  <span className="inline-flex items-center rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                    <Sparkles className="h-2.5 w-2.5 mr-0.5" /> PWA
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600 leading-snug">
                  मोबाइल एपको रूपमा इन्स्टल गर्नुहोस् र फुल-स्क्रिन अनुभव लिनुहोस्।
                </p>

                <div className="mt-3 flex items-center gap-2">
                  <button
                    onClick={handleInstallClick}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm shadow-indigo-300 hover:bg-indigo-700 active:scale-95 transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>इन्स्टल गर्नुहोस् (Install App)</span>
                  </button>
                  <button
                    onClick={handleDismiss}
                    className="rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 transition"
                  >
                    पछि (Later)
                  </button>
                </div>
              </div>
            </div>

            {/* iOS Safari Step-by-Step Instructions Modal */}
            {showIosGuide && (
              <div className="mt-3.5 pt-3 border-t border-indigo-100 text-xs text-slate-700 space-y-2 animate-fade-in bg-white/70 p-2.5 rounded-xl">
                <p className="font-semibold text-indigo-900">
                  iPhone मा इन्स्टल गर्ने तरिका (Install on iOS):
                </p>
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">1</span>
                  <span>Safari को तल रहेको <Share2 className="inline h-3.5 w-3.5 text-indigo-600 mx-0.5" /> <strong>Share</strong> बटन थिच्नुहोस्।</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">2</span>
                  <span>तल स्क्रोल गरी <PlusSquare className="inline h-3.5 w-3.5 text-indigo-600 mx-0.5" /> <strong>Add to Home Screen</strong> छान्नुहोस्।</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
