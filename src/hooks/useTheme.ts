import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

type Theme = 'light' | 'dark';

interface ThemeState {
  theme: Theme;
  isTransitioning: boolean;
  toggleTheme: (event?: React.MouseEvent<HTMLElement>) => void;
}

const THEME_STORAGE_KEY = 'sakurain-theme';

/**
 * 主题状态放在模块级 store 里，所有 useTheme 实例读同一份。
 *
 * 之前每个组件各持一份 useState('dark')：在阅读器里切到 light 之后，
 * 别的组件（岛上那个日/月图标、设置页）还以为自己是 dark，再点一次会把
 * 主题又设回同样的值，看着像「点了没反应」。改成共享 store 后只保留一个
 * 事实源，也少了一批重复渲染。
 */
let currentTheme: Theme | null = null;
const listeners = new Set<() => void>();

function readStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    /* 隐私模式下 localStorage 会抛错，忽略 */
  }
  return 'dark';
}

function getSnapshot(): Theme {
  if (currentTheme === null) currentTheme = readStoredTheme();
  return currentTheme;
}

// 服务端渲染与客户端首帧都按 dark，挂载后再同步到 localStorage 里的真实值。
function getServerSnapshot(): Theme {
  return 'dark';
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function applyTheme(next: Theme) {
  currentTheme = next;
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    /* 存不进去也不影响这一次切换 */
  }
  listeners.forEach((listener) => listener());
}

export function useTheme(): ThemeState {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const busyRef = useRef(false);

  // 首帧后把 <html data-theme> 对齐到真实值（站内联脚本已写过一次，这里兜底）。
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', getSnapshot());
  }, []);

  const toggleTheme = useCallback((_event?: React.MouseEvent<HTMLElement>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setIsTransitioning(true);

    const nextTheme: Theme = getSnapshot() === 'light' ? 'dark' : 'light';

    // 直接换 data-theme：颜色全部走 CSS 变量匹配。
    //
    // 这里以前会做三件很贵的事，全部去掉了：
    //  1. View Transition：会对整篇长文强制一次样式 + 布局计算（实测 600ms+）
    //  2. `.theme-transitioning *` 全站颜色过渡：几千个节点同时起动画
    //  3. 全屏涟漪（fixed inset-0 + scale(50) 的径向渐变）：每次切换重排整页
    // 现在一次切换只剩一次字符串属性替换，按钮短暂禁用防止连点。
    applyTheme(nextTheme);
    window.setTimeout(() => {
      busyRef.current = false;
      setIsTransitioning(false);
    }, 200);
  }, []);

  return { theme, isTransitioning, toggleTheme };
}
