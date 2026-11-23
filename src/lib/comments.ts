/**
 * 评论接口客户端（走 sakurain-api）。
 *
 * 事实源在后端 SQLite，这里只负责请求与类型；不再有前端密钥签名。
 */

import { API_BASE } from '@/config/version';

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
  limit = 20
): Promise<CommentListResult> {
  const params = new URLSearchParams({ postId, limit: String(limit) });
  if (cursor) params.set('cursor', String(cursor));
  const res = await fetch(`${API_BASE}/api/comments?${params.toString()}`, { cache: 'no-store' });
  if (!res.ok) {
    const err = await parseError(res);
    throw Object.assign(new Error(err.message || 'load failed'), err);
  }
  return res.json();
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
}
