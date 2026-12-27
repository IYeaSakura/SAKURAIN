'use client';

/**
 * ClientEffects —— 全局布局壳。
 *
 * 首屏加载、顶部页眉、全局音乐、终端模式和加载遮罩保留；
 * 之前铺满页面的鼠标拖尾、粒子、流光和光束默认关闭，让内容自己说话。
 */

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Toaster } from 'sonner';
import { MobileProvider, useMobileContext } from '@/contexts/MobileContext';
import { PerformanceProvider } from '@/contexts/PerformanceContext';
import { MusicPlayerProvider } from '@/contexts/MusicPlayerContext';
import { useStylePreset } from '@/hooks';
import { GlobalContextMenu } from '@/components/CustomContextMenu';
import { DebugProtection } from '@/components/DebugProtection';
import { SiteCursor } from '@/components/effects/SiteCursor';
import { LoadingPlaceholder } from '@/components/ui/loading-placeholder';
import { DynamicIsland } from '@/components/apple/DynamicIsland';

// 音乐播放器体积大且纯客户端，ssr:false 动态加载
const MusicPlayer = dynamic(
  () => import('@/components/MusicPlayer').then((m) => m.MusicPlayer),
  { ssr: false }
);

// 终端模式仅在切换 preset 时使用，非终端用户完全不下载这部分 JS。
const TerminalShell = dynamic(
  () => import('@/components/terminal/TerminalShell').then((m) => m.TerminalShell),
  { ssr: false }
);

/** 首屏加载管理：字体就绪或超时后移除遮罩。 */
function useInitialLoad() {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const fontsReady = Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ]);

    Promise.all([
      fontsReady,
      new Promise((resolve) => requestAnimationFrame(resolve)),
    ])
      .then(() => {
        if (!mounted) return;
        setTimeout(() => {
          if (mounted) setIsLoading(false);
        }, 50);
      })
      .catch(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return { isLoading };
}

function GlobalShell({ children }: { children: React.ReactNode }) {
  const { mounted, isMobile } = useMobileContext();
  const { preset } = useStylePreset();
  const { isLoading } = useInitialLoad();
  const isTerminal = preset.id === 'terminal';

  // 右下角浮动播放器只在桌面端挂载；移动端由顶部控制岛和 /music 页承担播放控制。
  const hideFloatingPlayer = !mounted || isMobile;

  return (
    <>
      <GlobalContextMenu />
      <DebugProtection />
      <SiteCursor />
      <Toaster position="top-center" />

      {/* 顶部统一页眉（终端模式不显示） */}
      {!isTerminal && <DynamicIsland />}

      {isTerminal ? <TerminalShell /> : children}

      {/* 全局音乐播放器：挂在 layout 内，切换页面不会中断 */}
      {!hideFloatingPlayer && <MusicPlayer />}

      {/* 首屏 Loading 覆盖层：children 保持挂载，加载完成后移除 */}
      {isLoading && (
        <div className="fixed inset-0 z-[9999]">
          <LoadingPlaceholder />
        </div>
      )}
    </>
  );
}

export default function ClientEffects({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MobileProvider>
      <PerformanceProvider>
        <MusicPlayerProvider>
          <GlobalShell>{children}</GlobalShell>
        </MusicPlayerProvider>
      </PerformanceProvider>
    </MobileProvider>
  );
}
