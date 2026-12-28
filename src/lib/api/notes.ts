/**
 * 开发日志客户端：优先读 sakurain-api，失败时回退到构建期静态数据。
 */

import { API_BASE } from '@/config/version';
import { CACHE_TTL, cachedJson } from '@/lib/client-cache';
import type { Note } from '@/lib/content/notes';

export interface NotesPayload {
  title: string;
  description: string;
  notes: Note[];
  total?: number;
}

const NOTES_API_URL = `${API_BASE}/api/notes`;
const NOTES_FALLBACK_URL = '/data/notes.json';

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isNote(value: unknown): value is Note {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.slug === 'string' &&
    typeof value.title === 'string' &&
    typeof value.content === 'string' &&
    typeof value.date === 'string' &&
    typeof value.difficulty === 'string' &&
    typeof value.wordCount === 'number' &&
    typeof value.readingTime === 'string' &&
    typeof value.yearMonth === 'string' &&
    typeof value.fullDate === 'string' &&
    typeof value.fullTime === 'string' &&
    typeof value.timestamp === 'number'
  );
}

export function isNotesPayload(value: unknown): value is NotesPayload {
  if (!isRecord(value)) return false;
  return (
    typeof value.title === 'string' &&
    typeof value.description === 'string' &&
    Array.isArray(value.notes) &&
    value.notes.every(isNote)
  );
}

export async function fetchNotes(
  onUpdate?: (data: NotesPayload) => void
): Promise<NotesPayload> {
  try {
    return await cachedJson<NotesPayload>(NOTES_API_URL, {
      ttl: CACHE_TTL.apiList,
      persist: true,
      validate: isNotesPayload,
      onUpdate,
    });
  } catch (error) {
    console.warn('[notes] backend unavailable, using static fallback:', error);
    return cachedJson<NotesPayload>(NOTES_FALLBACK_URL, {
      ttl: CACHE_TTL.staticData,
      persist: true,
      validate: isNotesPayload,
      onUpdate,
    });
  }
}
