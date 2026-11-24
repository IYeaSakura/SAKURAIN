'use client';

/**
 * 评论表单：昵称/邮箱/内容 + Markdown 预览 + 字数 + 草稿记忆 + 邮箱后缀补全。
 *
 * 防滥用交给后端（蜜罐 + 提交耗时 + 限流），前端只负责把蜜罐和计时带上。
 * 昵称、邮箱在这里按规则先校验一遍，错误落在对应输入框下面。
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { MarkdownRenderer } from '@/components/markdown/MarkdownRenderer';
import {
  COMMON_EMAIL_DOMAINS,
  isValidEmail,
  isValidNickname,
  type ApiError,
} from '@/lib/comments';

const NICK_KEY = 'sakurain-cmt-nick';
const EMAIL_KEY = 'sakurain-cmt-email';
const MAX_LEN = 2000;

export interface ReplyTarget {
  /** 挂到哪条顶层评论下 */
  rootId: number;
  /** 被回复的人（用于 @ 展示） */
  nickname: string;
  /** 是否是对二级评论的回复（用 @ 而不是新建层级） */
  mention: boolean;
}

export interface CommentFormProps {
  submitting: boolean;
  replyTo: ReplyTarget | null;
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
    replyMention: string;
    markdownSyntax: string;
    submit: string;
    loading: string;
    nicknamePlaceholder: string;
    emailPlaceholder: string;
    contentPlaceholder: string;
    cancelReply: string;
    preview: string;
    write: string;
    nicknameRule: string;
    emailInvalid: string;
    emailCommon: string;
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
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(0);
  const startRef = useRef<number>(0);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const emailWrapRef = useRef<HTMLDivElement | null>(null);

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

  // 点别处收起邮箱补全
  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!emailWrapRef.current?.contains(event.target as Node)) setSuggestOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const remaining = MAX_LEN - content.length;
  const replyTitle = useMemo(() => {
    if (!replyTo) return '';
    const template = replyTo.mention ? t.replyMention : t.replyTo;
    return template.replace('{name}', replyTo.nickname);
  }, [replyTo, t.replyTo, t.replyMention]);

  /** 输入框里的本地部分 + 已键入的域名过滤，算出可选后缀 */
  const suggestions = useMemo(() => {
    const value = email.trim().toLowerCase();
    const at = value.indexOf('@');
    if (!value) return [];
    const local = at >= 0 ? value.slice(0, at) : value;
    if (!local) return [];
    const typedDomain = at >= 0 ? value.slice(at + 1) : '';
    return COMMON_EMAIL_DOMAINS.filter((domain) => !typedDomain || domain.startsWith(typedDomain)).slice(0, 6);
  }, [email]);

  const openSuggestions = () => {
    if (suggestions.length) {
      setSuggestOpen(true);
      setActiveSuggestion(0);
    }
  };

  const applySuggestion = (domain: string) => {
    const value = email.trim().toLowerCase();
    const local = value.includes('@') ? value.slice(0, value.indexOf('@')) : value;
    const next = `${local}@${domain}`;
    setEmail(next);
    setSuggestOpen(false);
    emailRef.current?.focus();
    // 光标放到末尾，方便继续输入
    requestAnimationFrame(() => {
      const el = emailRef.current;
      if (el) el.setSelectionRange(next.length, next.length);
    });
  };

  const handleEmailKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!suggestOpen || !suggestions.length) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') openSuggestions();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveSuggestion((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveSuggestion((prev) => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      applySuggestion(suggestions[activeSuggestion]);
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      setSuggestOpen(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setLocalError(null);
    if (!isValidNickname(nickname)) {
      setLocalError(t.nicknameRule);
      return;
    }
    if (!isValidEmail(email)) {
      setLocalError(t.emailInvalid);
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
    setSuggestOpen(false);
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

        <div className="comment-email-field" ref={emailWrapRef}>
          <input
            ref={emailRef}
            className="comment-input"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setActiveSuggestion(0);
              setSuggestOpen(true);
            }}
            onFocus={() => {
              if (suggestions.length) setSuggestOpen(true);
            }}
            onKeyDown={handleEmailKeyDown}
            placeholder={t.emailPlaceholder}
            aria-label={t.emailPlaceholder}
            aria-autocomplete="list"
            aria-expanded={suggestOpen}
            role="combobox"
            aria-controls="comment-email-suggestions"
            required
          />
          {suggestOpen && suggestions.length > 0 && (
            <div className="email-suggest" id="comment-email-suggestions" role="listbox">
              <div className="email-suggest-label">{t.emailCommon}</div>
              {suggestions.map((domain, index) => (
                <button
                  type="button"
                  key={domain}
                  role="option"
                  aria-selected={index === activeSuggestion}
                  className={`email-suggest-item${index === activeSuggestion ? ' is-active' : ''}`}
                  onMouseEnter={() => setActiveSuggestion(index)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    applySuggestion(domain);
                  }}
                >
                  <span className="email-suggest-at">@</span>
                  {domain}
                </button>
              ))}
            </div>
          )}
        </div>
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

        <button type="button" className="comment-link-btn" onClick={() => setPreview((v) => !v)}>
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
    invalid_nickname: '昵称 2–20 位，中英文或数字开头，可用 - 和 _',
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
