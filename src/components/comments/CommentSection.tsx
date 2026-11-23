'use client';

/**
 * 评论区容器：进视口才加载、分页、回复、删除自己的评论。
 *
 * 数据全部来自 sakurain-api（/api/comments），失败时给出重试，不再静默降级。
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { MarkdownRenderer } from '@/components/markdown/MarkdownRenderer';
import { useTranslation } from '@/hooks';
import {
  createComment,
  deleteComment,
  fetchComments,
  readEditToken,
  saveEditToken,
  type CommentItem,
} from '@/lib/comments';
import { CommentForm, describeApiError } from './CommentForm';
import './comments.css';

interface CommentSectionProps {
  postId: string;
}

export function CommentSection({ postId }: CommentSectionProps) {
  const { t } = useTranslation();
  const [items, setItems] = useState<CommentItem[]>([]);
  const [total, setTotal] = useState(0);
  const [cursor, setCursor] = useState<number | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<{ id: number; nickname: string } | null>(null);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [ownTokens, setOwnTokens] = useState<Record<number, string>>({});
  const containerRef = useRef<HTMLDivElement | null>(null);
  const loadedRef = useRef(false);

  const load = useCallback(
    async (next?: number | null) => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await fetchComments(postId, next, 20);
        setItems((prev) => (next ? [...prev, ...data.comments] : data.comments));
        setTotal(data.total);
        setCursor(data.nextCursor);
        setEnabled(data.enabled);
        const tokens: Record<number, string> = {};
        data.comments.forEach((c) => {
          const token = readEditToken(c.id);
          if (token) tokens[c.id] = token;
        });
        if (Object.keys(tokens).length) setOwnTokens((prev) => ({ ...prev, ...tokens }));
      } catch (err) {
        setLoadError(describeApiError(err));
      } finally {
        setLoading(false);
      }
    },
    [postId]
  );

  // 评论区进入视口再加载，别拖文章首屏
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      load();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loadedRef.current) {
          loadedRef.current = true;
          load();
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [load]);

  const handleSubmit = async (values: {
    nickname: string;
    email: string;
    content: string;
    isMarkdown: boolean;
    website: string;
    elapsedMs: number;
  }) => {
    setSubmitting(true);
    setFormError(null);
    try {
      const result = await createComment({
        postId,
        nickname: values.nickname,
        email: values.email,
        content: values.content,
        isMarkdown: values.isMarkdown,
        parentId: replyTo?.id ?? null,
        replyTo: replyTo?.nickname ?? null,
        website: values.website,
        elapsedMs: values.elapsedMs,
      });
      if (result.id && result.editToken) {
        saveEditToken(result.id, result.editToken);
        setOwnTokens((prev) => ({ ...prev, [result.id as number]: result.editToken as string }));
      }
      if (result.status === 'pending') {
        setNotice(t.blog.commentForm.pendingNotice);
      } else {
        setNotice(t.blog.commentForm.success);
      }
      setReplyTo(null);
      await load();
      setTimeout(() => setNotice(null), 4000);
    } catch (err) {
      setFormError(describeApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    const token = ownTokens[id] || readEditToken(id);
    if (!token) return;
    if (!window.confirm(t.blog.commentForm.deleteConfirm)) return;
    try {
      await deleteComment(id, token);
      setNotice(t.blog.commentForm.deleted);
      await load();
      setTimeout(() => setNotice(null), 3000);
    } catch {
      setNotice(t.blog.commentForm.deleteFailed);
      setTimeout(() => setNotice(null), 3000);
    }
  };

  const toggleReplies = (id: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const formatTime = (value: string) => {
    const date = new Date(value);
    const diff = Date.now() - date.getTime();
    const { relativeTime } = t.blog.commentForm;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 1) return '刚刚';
    if (minutes < 60) return relativeTime.minutes.replace('{count}', String(minutes));
    if (hours < 24) return relativeTime.hours.replace('{count}', String(hours));
    if (days < 7) return relativeTime.days.replace('{count}', String(days));
    return date.toLocaleDateString('zh-CN');
  };

  const renderComment = (comment: CommentItem, isReply = false) => {
    const token = ownTokens[comment.id];
    const replies = comment.replies || [];
    const isExpanded = expanded.has(comment.id);
    return (
      <div key={comment.id} className={`comment-item${isReply ? ' comment-item-reply' : ''}`}>
        <div className="comment-avatar" style={{ background: comment.avatarColor }} aria-hidden />
        <div className="comment-body">
          <div className="comment-head">
            <span className="comment-name">{comment.nickname}</span>
            {comment.replyTo && <span className="comment-reply-to">回复 {comment.replyTo}</span>}
            <time className="comment-time" dateTime={comment.createdAt}>
              {formatTime(comment.createdAt)}
            </time>
          </div>
          <div className="comment-markdown">
            {comment.isMarkdown ? (
              <MarkdownRenderer content={comment.content} />
            ) : (
              <p className="comment-text">{comment.content}</p>
            )}
          </div>
          <div className="comment-actions">
            {!isReply && (
              <button
                type="button"
                className="comment-link-btn"
                onClick={() => setReplyTo({ id: comment.id, nickname: comment.nickname })}
              >
                {t.blog.commentForm.replyTo.replace('{name}', comment.nickname)}
              </button>
            )}
            {token && (
              <button type="button" className="comment-link-btn" onClick={() => handleDelete(comment.id)}>
                {t.blog.commentForm.delete}
              </button>
            )}
            {!isReply && replies.length > 0 && (
              <button type="button" className="comment-link-btn" onClick={() => toggleReplies(comment.id)}>
                {(isExpanded ? t.blog.commentForm.collapseReplies : t.blog.commentForm.expandReplies).replace(
                  '{count}',
                  String(replies.length)
                )}
              </button>
            )}
          </div>
          {isExpanded &&
            replies.map((reply) => (
              <div key={reply.id} className="comment-replies">
                {renderComment(reply, true)}
              </div>
            ))}
        </div>
      </div>
    );
  };

  return (
    <section className="comment-section" ref={containerRef} aria-labelledby="comments-title">
      <h2 id="comments-title" className="comment-title">
        {t.blog.commentForm.titleSimple}
        {total > 0 ? ` · ${total}` : ''}
      </h2>

      {notice && (
        <p className="comment-notice" role="status" aria-live="polite">
          {notice}
        </p>
      )}

      {loading && items.length === 0 && (
        <p className="comment-state">{t.blog.commentForm.loadingComments}</p>
      )}

      {loadError && (
        <div className="comment-state">
          <p>{t.blog.commentForm.loadFailed}</p>
          <button type="button" className="comment-link-btn" onClick={() => load()}>
            {t.blog.commentForm.retry}
          </button>
        </div>
      )}

      {!loading && !loadError && items.length === 0 && (
        <p className="comment-state">{t.blog.commentForm.emptyHint}</p>
      )}

      <div className="comment-list">
        {items.map((comment) => renderComment(comment))}
      </div>

      {cursor && (
        <button
          type="button"
          className="comment-link-btn comment-load-more"
          onClick={() => load(cursor)}
          disabled={loading}
        >
          {loading ? t.blog.commentForm.loading : t.blog.commentForm.loadMore}
        </button>
      )}

      {enabled ? (
        <CommentForm
          submitting={submitting}
          replyTo={replyTo}
          error={formError}
          onSubmit={handleSubmit}
          onCancelReply={() => setReplyTo(null)}
          t={{
            replyTo: t.blog.commentForm.replyTo,
            markdownSyntax: t.blog.commentForm.markdownSyntax,
            submit: t.blog.commentForm.submit,
            loading: t.blog.commentForm.loading,
            nicknamePlaceholder: t.blog.commentForm.nicknamePlaceholder,
            emailPlaceholder: t.blog.commentForm.emailPlaceholder,
            contentPlaceholder: t.blog.commentForm.contentPlaceholder,
            cancelReply: t.blog.commentForm.cancelReply,
            preview: t.blog.commentForm.preview,
            write: t.blog.commentForm.write,
          }}
        />
      ) : (
        <p className="comment-state">{t.blog.commentForm.serviceUnavailable}</p>
      )}
    </section>
  );
}
