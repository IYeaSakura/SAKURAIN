/**
 * 评论接口客户端（走 sakurain-api）。
 *
 * 事实源在后端 SQLite，这里只负责请求与类型；不再有前端密钥签名。
 */

import { API_BASE } from '@/config/version';
import { CACHE_TTL, cachedJson, invalidateCache, isValidArray } from '@/lib/client-cache';

export interface CommentItem {
  id: number;
  nickname: string;
  avatarColor: string;
  content: string;
  isMarkdown: boolean;
  createdAt: string;
  parentId: number | null;
  replyTo: string | null;
  replies: CommentItem[];
}

export interface CommentListResult {
  postId: string;
  comments: CommentItem[];
  total: number;
  nextCursor: number | null;
  enabled: boolean;
  moderation: 'off' | 'pending';
}

export interface CreateResult {
  ok: boolean;
  id: number | null;
  status?: 'visible' | 'pending';
  editToken?: string;
  createdAt?: string;
}

export interface ApiError {
  code: string;
  message: string;
}

const TOKEN_PREFIX = 'sakurain-cmt-token:';

export function saveEditToken(id: number, token: string) {
  try {
    localStorage.setItem(`${TOKEN_PREFIX}${id}`, token);
  } catch {
    /* 隐私模式下写不进去，忽略 */
  }
}

export function readEditToken(id: number): string | null {
  try {
    return localStorage.getItem(`${TOKEN_PREFIX}${id}`);
  } catch {
    return null;
  }
}

async function parseError(res: Response): Promise<ApiError> {
  try {
    const data = await res.json();
    const detail = data?.detail;
    if (detail && typeof detail === 'object') {
      return { code: String(detail.code || 'error'), message: String(detail.message || '') };
    }
    return { code: 'error', message: String(detail || data?.error || '') };
  } catch {
    return { code: 'error', message: '' };
  }
}

export async function fetchComments(
  postId: string,
  cursor?: number | null,
  limit = 20,
  onUpdate?: (data: CommentListResult) => void
): Promise<CommentListResult> {
  const params = new URLSearchParams({ postId, limit: String(limit) });
  if (cursor) params.set('cursor', String(cursor));
  const url = `${API_BASE}/api/comments?${params.toString()}`;
  return cachedJson<CommentListResult>(url, {
    ttl: CACHE_TTL.comments,
    persist: true,
    validate: (value): value is CommentListResult =>
      !!value &&
      typeof value === 'object' &&
      isValidArray<CommentItem>((value as CommentListResult).comments),
    onUpdate,
  });
}

export async function createComment(payload: {
  postId: string;
  nickname: string;
  email: string;
  content: string;
  isMarkdown: boolean;
  parentId?: number | null;
  replyTo?: string | null;
  website?: string;
  elapsedMs: number;
}): Promise<CreateResult> {
  const res = await fetch(`${API_BASE}/api/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await parseError(res);
    throw Object.assign(new Error(err.message || 'submit failed'), err);
  }
  invalidateCache(`${API_BASE}/api/comments?`, { prefix: true });
  return res.json();
}

export async function deleteComment(id: number, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/comments/${id}`, {
    method: 'DELETE',
    headers: { 'X-Edit-Token': token },
  });
  if (!res.ok) {
    const err = await parseError(res);
    throw Object.assign(new Error(err.message || 'delete failed'), err);
  }
  invalidateCache(`${API_BASE}/api/comments?`, { prefix: true });
}

/* ------------------------------------------------------------------ 校验与展示 */

/** 昵称：中英文/数字开头，只允许中英文、数字、-、_，2–20 位 */
export const NICKNAME_RE = /^[\u4e00-\u9fa5A-Za-z0-9][\u4e00-\u9fa5A-Za-z0-9_-]{1,19}$/;

export function isValidNickname(value: string): boolean {
  return NICKNAME_RE.test(value.trim());
}

/**
 * 邮箱严格校验：
 * 本地部分 1–64 位，只允许常见字符且不能以点开头/结尾、不能连续点；
 * 域名至少两级，每级 1–63 位字母数字或连字符，顶级域 2–24 位字母。
 */
export const EMAIL_RE =
  /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;

export function isValidEmail(value: string): boolean {
  const email = value.trim();
  if (!email || email.length > 254) return false;
  const local = email.split('@')[0] || '';
  if (local.length > 64) return false;
  return EMAIL_RE.test(email);
}

/** 邮箱后缀快捷补全：按使用频率排，够用就行 */
export const COMMON_EMAIL_DOMAINS = [
  'qq.com',
  '163.com',
  '126.com',
  'outlook.com',
  'gmail.com',
  'foxmail.com',
  'sina.com',
  'icloud.com',
  'hotmail.com',
  'yeah.net',
] as const;

/** 头像底色：按昵称哈希取色，同一个人颜色稳定，看起来是随机分布的 */
const AVATAR_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e',
  '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
  '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
];

export function avatarColorFor(nickname: string): string {
  let hash = 0;
  const name = nickname || '?';
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

/** 头像上的字：昵称首个字符（中文取一个字，英文数字取一个大写） */
export function avatarInitial(nickname: string): string {
  const first = (nickname || '?').trim().charAt(0) || '?';
  return /[a-z]/.test(first) ? first.toUpperCase() : first;
}

