/**
 * 阅读进度、已读标记与书签的本地存储。
 *
 * 全部落 localStorage，不依赖后端：个人站的阅读量撑不起一套服务端书签。
 * 键名 `sakurain:reading:v1`，值是单个 JSON：
 *
 *   { positions: { [slug]: { ratio, at } }, read: { [slug]: at }, bookmarks: { [slug]: { title, at } } }
 *
 * 变更通过自定义事件广播，多个组件（文章页、列表页）能同步刷新。
 */

export const READING_STORAGE_KEY = 'sakurain:reading:v1';
export const READING_CHANGE_EVENT = 'sakurain:reading-change';

export interface ReadingPosition {
  /** 0-1 的滚动比例 */
  ratio: number;
  at: number;
}

export interface BookmarkEntry {
  title: string;
  at: number;
}

interface ReadingState {
  positions: Record<string, ReadingPosition>;
  read: Record<string, number>;
  bookmarks: Record<string, BookmarkEntry>;
}

const EMPTY: ReadingState = { positions: {}, read: {}, bookmarks: {} };

/** 超过这个比例算读完，允许用户在最末尾留一点空白。 */
export const READ_THRESHOLD = 0.9;

/** 低于这个比例不记位置，避免刚打开就退出留下 1% 的假进度。 */
const MIN_POSITION = 0.02;

function readState(): ReadingState {
  if (typeof window === 'undefined') return EMPTY;
  try {
    const raw = window.localStorage.getItem(READING_STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<ReadingState>;
    return {
      positions: parsed.positions ?? {},
      read: parsed.read ?? {},
      bookmarks: parsed.bookmarks ?? {},
    };
  } catch {
    return EMPTY;
  }
}

function writeState(state: ReadingState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(READING_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event(READING_CHANGE_EVENT));
  } catch {
    // 隐私模式下 localStorage 会抛错，静默降级：功能不可用但不影响阅读
  }
}

function notify() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(READING_CHANGE_EVENT));
}

export function getReadingPosition(slug: string): ReadingPosition | null {
  return readState().positions[slug] ?? null;
}

export function saveReadingPosition(slug: string, ratio: number) {
  if (!slug || !Number.isFinite(ratio)) return;
  const state = readState();
  if (ratio < MIN_POSITION) {
    if (!state.positions[slug]) return;
    delete state.positions[slug];
    writeState(state);
    return;
  }
  const previous = state.positions[slug];
  // 1% 以内的抖动不值得写盘
  if (previous && Math.abs(previous.ratio - ratio) < 0.01) return;
  state.positions[slug] = { ratio: Math.min(1, Math.max(0, ratio)), at: Date.now() };
  writeState(state);
}

export function clearReadingPosition(slug: string) {
  const state = readState();
  if (!state.positions[slug]) return;
  delete state.positions[slug];
  writeState(state);
}

export function markRead(slug: string) {
  if (!slug) return;
  const state = readState();
  if (state.read[slug]) return;
  state.read[slug] = Date.now();
  delete state.positions[slug];
  writeState(state);
}

export function isRead(slug: string): boolean {
  return Boolean(readState().read[slug]);
}

export function getReadMap(): Record<string, number> {
  return readState().read;
}

export function toggleBookmark(slug: string, title: string): boolean {
  if (!slug) return false;
  const state = readState();
  if (state.bookmarks[slug]) {
    delete state.bookmarks[slug];
    writeState(state);
    return false;
  }
  state.bookmarks[slug] = { title: title || slug, at: Date.now() };
  writeState(state);
  return true;
}

export function isBookmarked(slug: string): boolean {
  return Boolean(readState().bookmarks[slug]);
}

export function listBookmarks(): Array<{ slug: string } & BookmarkEntry> {
  const entries = Object.entries(readState().bookmarks);
  entries.sort((a, b) => b[1].at - a[1].at);
  return entries.map(([slug, value]) => ({ slug, ...value }));
}

export function removeBookmark(slug: string) {
  const state = readState();
  if (!state.bookmarks[slug]) return;
  delete state.bookmarks[slug];
  writeState(state);
}

/** 组件订阅这个事件即可在本书签/别的标签页改动时刷新。 */
export function onReadingChange(handler: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = () => handler();
  window.addEventListener(READING_CHANGE_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(READING_CHANGE_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

export { notify as notifyReadingChange };
