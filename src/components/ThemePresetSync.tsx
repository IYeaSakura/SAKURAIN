'use client';

/**
 * 风格与配色的旧绑定已经取消。
 *
 * 切风格现在只改排版与外壳，配色保持用户在设置里选的那套——之前在默认
 * 主题下进终端会被强行换成荧光绿，观感很跳。组件保留为空实现，避免动
 * layout 与 provider 的挂载结构。
 */

export function ThemePresetSync() {
  return null;
}
