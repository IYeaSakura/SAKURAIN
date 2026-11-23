'use client';

/**
 * 评论表单：昵称/邮箱/内容 + Markdown 预览 + 字数 + 草稿记忆。
 *
 * 防滥用交给后端（蜜罐 + 提交耗时 + 限流），前端只负责把蜜罐和计时带上，
 * 不再有滑块验证那种假校验。
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { MarkdownRenderer } from '@/components/markdown/MarkdownRenderer';
import type { ApiError } from '@/lib/comments';

const NICK_KEY = 'sakurain-cmt-nick';
const EMAIL_KEY = 'sakurain-cmt-email';
const MAX_LEN = 2000;

export interface CommentFormProps {
  submitting: boolean;
  replyTo: { id: number; nickname: string } | null;
  error: string | null;
  onSubmit: (values: {
    nickname: string;
    email: string;
    content: string;
    isMarkdown: boolean;
    website: string;
    elapsedMs: number;
  }) => void;
  onCancelReply: () => void;
  t: {
    replyTo: string;
    markdownSyntax: string;
    submit: string;
    loading: string;
    nicknamePlaceholder: string;
    emailPlaceholder: string;
    contentPlaceholder: string;
    cancelReply: string;
    preview: string;
    write: string;
  };
}

export function CommentForm({ submitting, replyTo, error, onSubmit, onCancelReply, t }: CommentFormProps) {
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [content, setContent] = useState('');
  const [isMarkdown, setIsMarkdown] = useState(false);
  const [preview, setPreview] = useState(false);
  const [website, setWebsite] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const startRef = useRef<number>(0);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);

  // 昵称/邮箱记在本机，下次不用重填
  useEffect(() => {
    try {
      setNickname(localStorage.getItem(NICK_KEY) || '');
      setEmail(localStorage.getItem(EMAIL_KEY) || '');
    } catch {
      /* 隐私模式忽略 */
    }
    startRef.current = Date.now();
  }, []);

  // 进入回复态时把焦点给内容框
  useEffect(() => {
    if (replyTo) {
      startRef.current = Date.now();
      contentRef.current?.focus();
    }
  }, [replyTo]);

  const remaining = MAX_LEN - content.length;
  const replyTitle = useMemo(
    () => (replyTo ? t.replyTo.replace('{name}', replyTo.nickname) : ''),
    [replyTo, t.replyTo]
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setLocalError(null);
    if (!nickname.trim() || nickname.trim().length < 2 || nickname.trim().length > 20) {
      setLocalError('昵称 2–20 个字');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setLocalError('邮箱格式不对');
      return;
    }
    if (!content.trim()) {
      setLocalError('评论不能为空');
      return;
    }
    if (content.length > MAX_LEN) {
      setLocalError(`最多 ${MAX_LEN} 个字`);
      return;
    }
    try {
      localStorage.setItem(NICK_KEY, nickname.trim());
      localStorage.setItem(EMAIL_KEY, email.trim().toLowerCase());
    } catch {
      /* 忽略 */
    }
    onSubmit({
      nickname: nickname.trim(),
      email: email.trim().toLowerCase(),
      content: content.trim(),
      isMarkdown,
      website,
      elapsedMs: Date.now() - startRef.current,
    });
    setContent('');
    setPreview(false);
  };

  const showError = localError || error;

  return (
    <form onSubmit={handleSubmit} className="comment-form" aria-label="评论表单">
      {replyTo && (
        <div className="comment-reply-hint">
          <span>{replyTitle}</span>
          <button type="button" onClick={onCancelReply}>
            {t.cancelReply}
          </button>
        </div>
      )}

      <div className="comment-form-row">
        <input
          className="comment-input"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder={t.nicknamePlaceholder}
          maxLength={20}
          aria-label={t.nicknamePlaceholder}
          required
        />
        <input
          className="comment-input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t.emailPlaceholder}
          aria-label={t.emailPlaceholder}
          required
        />
      </div>

      {/* 蜜罐：正常人看不到也不会填 */}
      <input
        className="comment-honeypot"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        aria-hidden
      />

      {preview ? (
        <div className="comment-preview">
          <MarkdownRenderer content={content || '_（空）_'} />
        </div>
      ) : (
        <textarea
          ref={contentRef}
          className="comment-textarea"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={t.contentPlaceholder}
          rows={4}
          aria-label={t.contentPlaceholder}
        />
      )}

      <div className="comment-form-foot">
        <label className="markdown-toggle">
          <input type="checkbox" checked={isMarkdown} onChange={(e) => setIsMarkdown(e.target.checked)} />
          <span className="toggle-label">{t.markdownSyntax}</span>
        </label>

        <button
          type="button"
          className="comment-link-btn"
          onClick={() => setPreview((v) => !v)}
        >
          {preview ? t.write : t.preview}
        </button>

        <span className="comment-counter" aria-live="off">
          {remaining}
        </span>

        <button type="submit" className="comment-submit" disabled={submitting}>
          {submitting ? t.loading : t.submit}
        </button>
      </div>

      <p className="comment-error" role="alert" aria-live="polite">
        {showError || ''}
      </p>
    </form>
  );
}

export function describeApiError(err: unknown): string {
  const e = err as (ApiError & Error) | undefined;
  const map: Record<string, string> = {
    invalid_email: '邮箱格式不对，或者用了临时邮箱',
    email_unreachable: '这个邮箱域名收不到信',
    invalid_nickname: '昵称 2–20 个字',
    content_empty: '评论不能为空',
    content_too_long: '评论太长了',
    too_fast: '提交得太快了，确认一下内容',
    rate_limited: '发得太频繁，歇一会儿再来',
    duplicate: '这条评论刚发过了',
    nested_reply: '只能回复顶层评论',
    comments_disabled: '评论暂时关闭了',
    post_limit: '这篇文章的评论满了，可以先回复已有评论',
  };
  if (e?.code && map[e.code]) return map[e.code];
  return e?.message || '提交失败，稍后再试';
}
