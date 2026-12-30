'use client';

/**
 * BookmarkButton —— 文章页右上角的收藏开关。
 *
 * 状态来自 localStorage（见 lib/reading-progress），点一下切换，
 * 并用 sonner 给个轻提示；不库存在服务端，所以不做跨设备同步。
 */

import { useEffect, useState } from 'react';
import { Bookmark } from 'lucide-react';
import { toast } from 'sonner';

import { useTranslation } from '@/hooks';
import { isBookmarked, onReadingChange, toggleBookmark } from '@/lib/reading-progress';

interface BookmarkButtonProps {
  slug: string;
  title: string;
}

export default function BookmarkButton({ slug, title }: BookmarkButtonProps) {
  const { t } = useTranslation();
  const [active, setActive] = useState(false);

  useEffect(() => {
    const sync = () => setActive(isBookmarked(slug));
    sync();
    return onReadingChange(sync);
  }, [slug]);

  const handleToggle = () => {
    const next = toggleBookmark(slug, title);
    setActive(next);
    toast(next ? t.blog.bookmarkAdded : t.blog.bookmarkRemoved, {
      duration: 1600,
      position: 'top-center',
    });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={active}
      aria-label={active ? t.blog.bookmarkRemove : t.blog.bookmarkAdd}
      title={active ? t.blog.bookmarkRemove : t.blog.bookmarkAdd}
      className="inline-flex h-9 w-9 items-center justify-center border-2 transition-colors"
      style={{
        borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
        color: active ? 'var(--accent-primary)' : 'var(--text-muted)',
        background: active ? 'color-mix(in srgb, var(--accent-primary) 12%, transparent)' : 'transparent',
      }}
    >
      <Bookmark className="h-4 w-4" fill={active ? 'currentColor' : 'none'} />
    </button>
  );
}
