import type { Metadata, Viewport } from "next";
import ClientEffects from "@/components/ClientEffects";
import { SearchProvider, LazyGlobalSearch } from "@/components/search";
import { ThemePresetSync } from "@/components/ThemePresetSync";
import { StylePresetProvider } from "@/contexts/StylePresetContext";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { COLOR_THEME_IDS } from "@/config/color-themes";
import { STYLE_PRESET_IDS } from "@/config/style-presets";
import {
  DEFAULT_DESCRIPTION,
  SITE_ICONS,
  SITE_JSON_LD,
  SITE_NAME,
  SITE_URL,
  buildMetadata,
} from "@/lib/seo";
import "./globals.css";
// 配色变量按 data-color-theme + data-theme 静态匹配，切主题时不再由 JS 写变量
import "@/styles/color-themes.generated.css";
import "@/styles/deep-sea-themes.css";
import "@/styles/deep-sea-pages.css";
import "./fonts/google-fonts.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...buildMetadata({
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    path: "/",
  }),
  icons: SITE_ICONS,
  manifest: "/manifest.webmanifest",
  applicationName: SITE_NAME,
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
  },
};

/**
 * `viewportFit: cover` lets the layout reach into the notch/home-indicator area
 * on iOS, which is what makes env(safe-area-inset-*) resolve to real values for
 * the music player's bottom bar.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f2ea" },
    { media: "(prefers-color-scheme: dark)", color: "#050a17" },
  ],
};

/**
 * Hydration script: restore the persisted locale, style preset, color theme and
 * user settings before the first paint to prevent a flash of defaults.
 */
const LOCALE_HYDRATION_SCRIPT = `
(function () {
  try {
    const locale = localStorage.getItem('sakurain-locale') || 'en';
    if (locale === 'zh') {
      document.documentElement.setAttribute('lang', 'zh-CN');
    } else {
      document.documentElement.setAttribute('lang', 'en');
    }
  } catch (e) {
    document.documentElement.setAttribute('lang', 'en');
  }
})();
`;

const THEME_HYDRATION_SCRIPT = `
(function () {
  try {
    // Next 静态导出会给每个路由生成一份 <route>.txt 的 RSC 数据。客户端路由
    // 拿它做过渡时偶尔会把地址栏也换成 .txt（例如 /settings.txt），那其实是
    // 数据文件不是页面。这里在首屏脚本里直接弹回真正的路径。
    const currentPath = location.pathname;
    if (currentPath.endsWith('.txt') && currentPath !== '/robots.txt') {
      const pagePath = currentPath.replace(/\.txt$/, '') || '/';
      location.replace(pagePath + location.search + location.hash);
      return;
    }
    const validPresets = ${JSON.stringify(STYLE_PRESET_IDS)};
    const rawPreset = localStorage.getItem('sakurain-style-preset') || 'default';
    const preset = validPresets.indexOf(rawPreset) >= 0 ? rawPreset : 'default';
    document.documentElement.setAttribute('data-preset', preset);
    const theme = localStorage.getItem('sakurain-theme') || 'dark';
    if (theme === 'light' || theme === 'dark') {
      document.documentElement.setAttribute('data-theme', theme);
    }
    const settingsRaw = localStorage.getItem('sakurain-settings');
    const settings = settingsRaw ? JSON.parse(settingsRaw) : {};
    const validThemes = ${JSON.stringify(COLOR_THEME_IDS)};
    // 配色跟风格解绑：切到终端风格只改排版与外壳，颜色仍用用户自己选的，
    // 否则默认主题下进终端会突然变成荧光绿。
    const colorTheme = validThemes.indexOf(settings.colorTheme) >= 0 ? settings.colorTheme : 'tech-blue';
    document.documentElement.setAttribute('data-color-theme', colorTheme);
    // 配色变量不在这里写：src/styles/color-themes.generated.css 按
    // [data-color-theme][data-theme] 静态匹配，属性一设好颜色就对。
    // 以前这里会往 <html> 上逐个 setProperty 十六个变量，切主题时同样要重写一遍，
    // 长文一次能卡一秒以上。
    const borderIntensity = typeof settings.borderIntensity === 'number' ? settings.borderIntensity : 1;
    const shadowIntensity = typeof settings.shadowIntensity === 'number' ? settings.shadowIntensity : 1;
    document.documentElement.style.setProperty('--border-weight', String(borderIntensity));
    document.documentElement.style.setProperty('--shadow-weight', String(shadowIntensity));
    document.documentElement.setAttribute('data-reduced-motion', settings.reducedMotion === true ? 'true' : 'false');
  } catch (e) {
    // Ignore storage access errors (e.g. private browsing).
  }
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="darkreader-lock" />
        {/* 站点与站主的 JSON-LD：让搜索结果能识别这是谁的主页 */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_JSON_LD) }}
        />
        {/* Preload the three key latin subsets used by --font-mono / --font-pixel
            so the swap to web fonts happens early instead of after CSS discovery. */}
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
          href="/fonts/google/tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxDcwg.woff2"
        />
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
          href="/fonts/google/pxiKyp0ihIEF2isfFJU.woff2"
        />
        <link
          rel="preload"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
          href="/fonts/google/e3t4euO8T-267oIAQAu6jDQyK3nVivM.woff2"
        />
        <script dangerouslySetInnerHTML={{ __html: LOCALE_HYDRATION_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_HYDRATION_SCRIPT }} />
      </head>
      <body>
        {/*
          Global layout layer (migrated from the old main.tsx GlobalLayout/PageLayout):
          Providers, Navigation, MusicPlayer, context menu, effects and first-screen
          loading are all mounted inside ClientEffects; children stays SSR-passed.
        */}
        <LanguageProvider>
          <SettingsProvider>
            <StylePresetProvider>
              <ThemePresetSync />
              <SearchProvider>
                <ClientEffects>{children}</ClientEffects>
                <LazyGlobalSearch />
              </SearchProvider>
            </StylePresetProvider>
          </SettingsProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
