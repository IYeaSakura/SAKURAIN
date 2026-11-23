import type { Metadata, Viewport } from "next";
import ClientEffects from "@/components/ClientEffects";
import { SearchProvider, GlobalSearch } from "@/components/search";
import { StylePresetProvider } from "@/contexts/StylePresetContext";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import "./globals.css";
// 配色变量按 data-color-theme + data-theme 静态匹配，切主题时不再由 JS 写变量
import "@/styles/color-themes.generated.css";
import "./fonts/google-fonts.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://sakurain.net"),
  title: "SAKURAIN | 2026",
  description: "SAKURAIN personal brand site — a practical, insightful and fun portal for tech creators.",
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
    const preset = localStorage.getItem('sakurain-style-preset') || 'default';
    if (preset === 'default' || preset === 'terminal') {
      document.documentElement.setAttribute('data-preset', preset);
    }
    const theme = localStorage.getItem('sakurain-theme') || 'dark';
    if (theme === 'light' || theme === 'dark') {
      document.documentElement.setAttribute('data-theme', theme);
    }
    const settingsRaw = localStorage.getItem('sakurain-settings');
    const settings = settingsRaw ? JSON.parse(settingsRaw) : {};
    const validThemes = ['tech-blue', 'brutalist', 'terminal-green', 'cyber-neon', 'pixel-purple', 'amber-retro'];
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
              <SearchProvider>
                <ClientEffects>{children}</ClientEffects>
                <GlobalSearch />
              </SearchProvider>
            </StylePresetProvider>
          </SettingsProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
