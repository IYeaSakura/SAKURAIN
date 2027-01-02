'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, X } from 'lucide-react';
import { usePwa } from './PwaProvider';
import { useTranslation } from '@/hooks';

const DISMISS_KEY = 'sakurain-pwa-prompt-dismissed';

export function InstallPrompt() {
  const { t } = useTranslation();
  const { canInstall, installed, install } = usePwa();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!canInstall || installed) return;

    let dismissed = false;
    try {
      dismissed = localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      // 隐私模式下 localStorage 可能不可用。
    }
    if (dismissed) return;

    const timer = window.setTimeout(() => setVisible(true), 9000);
    return () => window.clearTimeout(timer);
  }, [canInstall, installed]);

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // 忽略写入失败，关闭提示即可。
    }
    setVisible(false);
  };

  const handleInstall = async () => {
    setBusy(true);
    await install();
    setBusy(false);
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && canInstall && !installed ? (
        <motion.aside
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.22 }}
          className="fixed bottom-4 left-4 z-[80] w-[min(320px,calc(100vw-2rem))] overflow-hidden rounded-xl border p-4 shadow-2xl backdrop-blur-md"
          style={{
            background: 'var(--bg-secondary)',
            borderColor: 'var(--border-subtle)',
          }}
          aria-label={t.settings.pwaPromptTitle}
        >
            <button
              type="button"
              onClick={dismiss}
              className="absolute right-2 top-2 rounded-md p-1.5 transition hover:opacity-70"
              style={{ color: 'var(--text-muted)' }}
              aria-label={t.common.close}
            >
            <X className="h-3.5 w-3.5" />
          </button>
          <div className="flex items-start gap-3">
            <span
              className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border"
              style={{
                borderColor: 'var(--border-subtle)',
                background: 'var(--bg-tertiary)',
                color: 'var(--accent-primary)',
              }}
            >
              <Download className="h-4 w-4" />
            </span>
            <div className="min-w-0 pr-4">
              <p
                className="font-pixel text-xs"
                style={{ color: 'var(--text-primary)' }}
              >
                {t.settings.pwaPromptTitle}
              </p>
              <p
                className="mt-1 text-[11px] leading-relaxed"
                style={{ color: 'var(--text-muted)' }}
              >
                {t.settings.pwaPromptBody}
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={dismiss}
              className="rounded-md px-2.5 py-1.5 text-[11px] transition hover:opacity-70"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.settings.pwaNotNow}
            </button>
            <button
              type="button"
              onClick={handleInstall}
              disabled={busy}
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-medium transition hover:brightness-110 disabled:opacity-60"
              style={{
                background: 'var(--accent-primary)',
                color: 'var(--bg-primary)',
              }}
            >
              <Download className="h-3 w-3" />
              {t.settings.pwaInstall}
            </button>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
