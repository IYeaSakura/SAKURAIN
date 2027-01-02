'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type PwaInstallResult = 'accepted' | 'dismissed' | 'unavailable';

interface PwaContextValue {
  /** 浏览器给了 beforeinstallprompt，可以一键安装。 */
  canInstall: boolean;
  /** 已经以独立窗口运行，或用户刚装完。 */
  installed: boolean;
  /** 当前是否安全上下文且注册了 Service Worker。 */
  swReady: boolean;
  isIos: boolean;
  install: () => Promise<PwaInstallResult>;
}

const PwaContext = createContext<PwaContextValue | null>(null);

function isStandaloneDisplay() {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [swReady, setSwReady] = useState(false);

  const isIos = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
  }, []);

  useEffect(() => {
    setInstalled(isStandaloneDisplay());

    const media = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = () => setInstalled(media.matches);
    media.addEventListener?.('change', onDisplayModeChange);

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    let cancelled = false;
    let register: (() => void) | null = null;
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      register = () => {
        navigator.serviceWorker
          .register('/sw.js', { scope: '/' })
          .then((registration) => {
            if (!cancelled) setSwReady(true);
            registration.update().catch(() => {
              // 更新检查失败不影响当前缓存。
            });
          })
          .catch(() => {
            // 注册失败不影响正常浏览；设置页会显示缓存未就绪。
          });
      };

      if (document.readyState === 'complete') {
        register();
      } else {
        window.addEventListener('load', register, { once: true });
      }
    }

    return () => {
      cancelled = true;
      media.removeEventListener?.('change', onDisplayModeChange);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      if (register) window.removeEventListener('load', register);
    };
  }, []);

  const install = useCallback(async (): Promise<PwaInstallResult> => {
    const promptEvent = deferredPrompt;
    if (!promptEvent) return 'unavailable';

    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === 'accepted') setInstalled(true);
      return choice.outcome;
    } catch {
      setDeferredPrompt(null);
      return 'unavailable';
    }
  }, [deferredPrompt]);

  const value = useMemo<PwaContextValue>(
    () => ({
      canInstall: deferredPrompt !== null,
      installed,
      swReady,
      isIos,
      install,
    }),
    [deferredPrompt, installed, swReady, isIos, install]
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}

export function usePwa() {
  const context = useContext(PwaContext);
  if (!context) {
    throw new Error('usePwa must be used within PwaProvider');
  }
  return context;
}
