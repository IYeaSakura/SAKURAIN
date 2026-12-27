'use client';

/**
 * CustomContextMenu —— 站点右键菜单。
 *
 * 输入框、文本域和可编辑区域交还给浏览器原生菜单；
 * 其他区域使用轻量的玻璃菜单，支持边缘翻转、Esc 与方向键操作。
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { useRouter } from 'next/navigation';
import {
  Copy,
  ExternalLink,
  Home,
  Info,
  Link as LinkIcon,
  RefreshCw,
  Search,
  Share,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { deploymentConfig } from '@/config/deployment-config';
import { toast } from 'sonner';
import { useTranslation } from '@/hooks';

interface MenuItem {
  icon: LucideIcon;
  label: string;
  onClick: () => void | Promise<void>;
  shortcut?: string;
}

interface CustomContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  selectedText?: string;
  linkUrl?: string;
}

export function CustomContextMenu({
  x,
  y,
  onClose,
  selectedText,
  linkUrl,
}: CustomContextMenuProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x, y });
  const [ready, setReady] = useState(false);

  // 在浏览器绘制前把菜单拉回视口，避免先闪一下再跳。
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const rect = menu.getBoundingClientRect();
    const margin = 8;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let nextX = x + rect.width + margin > viewportWidth ? x - rect.width : x;
    let nextY = y + rect.height + margin > viewportHeight ? y - rect.height : y;
    nextX = Math.min(Math.max(margin, nextX), Math.max(margin, viewportWidth - rect.width - margin));
    nextY = Math.min(Math.max(margin, nextY), Math.max(margin, viewportHeight - rect.height - margin));

    setPosition({ x: nextX, y: nextY });
    setReady(true);
  }, [x, y]);

  useEffect(() => {
    if (!ready) return;
    const firstItem = menuRef.current?.querySelector<HTMLButtonElement>(
      '[role="menuitem"]:not(:disabled)',
    );
    firstItem?.focus({ preventScroll: true });
  }, [ready]);

  useEffect(() => {
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      onClose();
    };
    const closeOnScroll = (event: Event) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      onClose();
    };
    const closeOnResize = () => onClose();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('pointerdown', closeOnOutsidePointer, true);
    window.addEventListener('scroll', closeOnScroll, true);
    window.addEventListener('resize', closeOnResize);
    window.addEventListener('blur', closeOnResize);
    document.addEventListener('keydown', closeOnEscape, true);
    return () => {
      window.removeEventListener('pointerdown', closeOnOutsidePointer, true);
      window.removeEventListener('scroll', closeOnScroll, true);
      window.removeEventListener('resize', closeOnResize);
      window.removeEventListener('blur', closeOnResize);
      document.removeEventListener('keydown', closeOnEscape, true);
    };
  }, [onClose]);

  const copyText = useCallback(async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      console.error('Failed to copy:', error);
    }

    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.setAttribute('readonly', '');
      textArea.style.position = 'fixed';
      textArea.style.left = '-9999px';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textArea);
      return copied;
    } catch (error) {
      console.error('Fallback copy also failed:', error);
      return false;
    }
  }, []);

  const handleCopy = useCallback(async () => {
    if (selectedText) await copyText(selectedText);
  }, [copyText, selectedText]);

  const handleSearch = useCallback(() => {
    if (!selectedText) return;
    const searchUrl = `https://www.bing.com/search?q=${encodeURIComponent(selectedText)}`;
    window.open(searchUrl, '_blank', 'noopener,noreferrer');
  }, [selectedText]);

  const handleRefresh = useCallback(() => {
    window.location.reload();
  }, []);

  const handleGoHome = useCallback(() => {
    if (deploymentConfig.useWindowLocation) {
      window.location.href = 'https://sakurain.net';
    } else {
      router.push('/');
    }
  }, [router]);

  const handleShare = useCallback(async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url });
        return;
      }
      const copied = await copyText(url);
      if (copied) toast.success(t.customContextMenu.linkCopied);
    } catch (error) {
      if ((error as DOMException).name !== 'AbortError') {
        console.error('Failed to share:', error);
      }
    }
  }, [copyText, t]);

  const handleAbout = useCallback(() => {
    if (deploymentConfig.useWindowLocation) {
      window.location.href = '/about';
    } else {
      router.push('/about');
    }
  }, [router]);

  const handleOpenLink = useCallback(() => {
    if (linkUrl) window.open(linkUrl, '_blank', 'noopener,noreferrer');
  }, [linkUrl]);

  const handleCopyLink = useCallback(async () => {
    if (!linkUrl) return;
    if (await copyText(linkUrl)) {
      toast.success(t.customContextMenu.linkCopied);
    }
  }, [copyText, linkUrl, t]);

  const groups: MenuItem[][] = [];
  if (linkUrl) {
    groups.push([
      { icon: ExternalLink, label: t.customContextMenu.openInNewTab, onClick: handleOpenLink },
      { icon: LinkIcon, label: t.customContextMenu.copyLinkUrl, onClick: handleCopyLink },
    ]);
  }
  if (selectedText) {
    groups.push([
      {
        icon: Copy,
        label: t.customContextMenu.copy,
        onClick: handleCopy,
        shortcut: 'Ctrl+C',
      },
      { icon: Search, label: t.customContextMenu.searchWithBing, onClick: handleSearch },
    ]);
  }
  groups.push([
    { icon: RefreshCw, label: t.customContextMenu.refreshPage, onClick: handleRefresh, shortcut: 'F5' },
    { icon: Share, label: t.customContextMenu.sharePage, onClick: handleShare },
    { icon: Home, label: t.customContextMenu.backToHome, onClick: handleGoHome },
    { icon: Info, label: t.customContextMenu.about, onClick: handleAbout },
  ]);

  const focusItem = (direction: 1 | -1 | 'first' | 'last') => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [],
    );
    if (items.length === 0) return;
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    let next: number;
    if (direction === 'first') next = 0;
    else if (direction === 'last') next = items.length - 1;
    else next = current + direction;
    if (next < 0) next = items.length - 1;
    if (next >= items.length) next = 0;
    items[next]?.focus({ preventScroll: true });
  };

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusItem(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusItem(-1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusItem('first');
    } else if (event.key === 'End') {
      event.preventDefault();
      focusItem('last');
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <div
      ref={menuRef}
      className="ff-context-menu"
      role="menu"
      tabIndex={-1}
      onKeyDown={handleMenuKeyDown}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      style={{
        left: position.x,
        top: position.y,
        visibility: ready ? 'visible' : 'hidden',
      }}
    >
      {groups.map((group, groupIndex) => (
        <div className="ff-context-menu-group" role="group" key={groupIndex}>
          {group.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className="ff-context-menu-item"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onClose();
                void item.onClick();
              }}
            >
              <item.icon className="ff-context-menu-icon" />
              <span className="ff-context-menu-label">{item.label}</span>
              {item.shortcut && <span className="ff-context-menu-shortcut">{item.shortcut}</span>}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

function getLinkUrl(element: Element): string {
  const linkElement = element.closest('a[href]') as HTMLAnchorElement | null;
  return linkElement?.href || '';
}

function normalizeUrl(text: string): string {
  const candidate = text.trim();
  if (!candidate) return '';
  const withScheme = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    return url.toString();
  } catch {
    return '';
  }
}

export function GlobalContextMenu() {
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);
  const [selectedText, setSelectedText] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [isMounted, setIsMounted] = useState(false);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setIsMounted(true);
    return () => setIsMounted(false);
  }, []);

  const handleClose = useCallback(() => {
    setMenuPosition(null);
    setSelectedText('');
    setLinkUrl('');
    const previous = previousFocusRef.current;
    previousFocusRef.current = null;
    if (previous && document.contains(previous)) {
      previous.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    if (!isMounted) return;

    const handleContextMenu = (event: MouseEvent) => {
      if (!window.matchMedia('(any-pointer: fine)').matches) return;

      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      // 菜单自身和外层可编辑控件都交还给浏览器原生菜单。
      if (
        target.closest('.ff-context-menu') ||
        target.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        handleClose();
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;

      const selection = window.getSelection();
      const text = selection?.toString().trim() || '';
      const link = getLinkUrl(target);
      const selectedUrl = !link && text ? normalizeUrl(text) : '';

      setMenuPosition({ x: event.clientX, y: event.clientY });
      setSelectedText(text);
      setLinkUrl(link || selectedUrl);
    };

    document.addEventListener('contextmenu', handleContextMenu, true);
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu, true);
    };
  }, [handleClose, isMounted]);

  if (!isMounted) return null;

  return (
    <>
      {menuPosition && (
        <CustomContextMenu
          x={menuPosition.x}
          y={menuPosition.y}
          onClose={handleClose}
          selectedText={selectedText}
          linkUrl={linkUrl}
        />
      )}
    </>
  );
}
