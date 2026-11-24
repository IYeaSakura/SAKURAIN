'use client';

/**
 * 评论区容器：进视口才加载、分页、回复、删除自己的评论。
 *
 * 展示规则：只做两级。二级评论默认全部展开；再对二级回复时不建第三级，
 * 而是挂在同一条顶层评论下，用「@某人」标出回复对象。
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { MarkdownRenderer } from '@/components/markdown/MarkdownRenderer';
import { useTranslation } from '@/hooks';
import {
  avatarColorFor,
  avatarInitial,
  createComment,
  deleteComment,
  fetchComments,
  readEditToken,
  saveEditToken,
  type CommentItem,
} from '@/lib/comments';
import { CommentForm, describeApiError, type ReplyTarget } from './CommentForm';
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
  const [replyTo, setReplyTo] = useState<ReplyTarget | null>(null);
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
        parentId: replyTo?.rootId ?? null,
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

  const startReply = (target: ReplyTarget) => {
    setFormError(null);
    setReplyTo(target);
    containerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /** 二级评论：不建三级，回复时挂回顶层并用 @ 提示 */
  const renderReply = (reply: CommentItem, rootId: number) => {
    const token = ownTokens[reply.id];
    return (
      <div key={reply.id} className="comment-item comment-item-reply">
        <div
          className="comment-avatar"
          style={{ background: avatarColorFor(reply.nickname) }}
          aria-hidden
        >
          {avatarInitial(reply.nickname)}
        </div>
        <div className="comment-body">
          <div className="comment-head">
            <span className="comment-name">{reply.nickname}</span>
            {reply.replyTo && <span className="comment-mention">@{reply.replyTo}</span>}
            <time className="comment-time" dateTime={reply.createdAt}>
              {formatTime(reply.createdAt)}
            </time>
          </div>
          <div className="comment-markdown">
            {reply.isMarkdown ? (
              <MarkdownRenderer content={reply.content} />
            ) : (
              <p className="comment-text">{reply.content}</p>
            )}
          </div>
          <div className="comment-actions">
            <button
              type="button"
              className="comment-link-btn"
              onClick={() =>
                startReply({ rootId, nickname: reply.nickname, mention: true })
              }
            >
              {t.blog.commentForm.replyMention.replace('{name}', reply.nickname)}
            </button>
            {token && (
              <button type="button" className="comment-link-btn" onClick={() => handleDelete(reply.id)}>
                {t.blog.commentForm.delete}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderComment = (comment: CommentItem) => {
    const token = ownTokens[comment.id];
    const replies = comment.replies || [];
    return (
      <div key={comment.id} className="comment-item">
        <div
          className="comment-avatar"
          style={{ background: avatarColorFor(comment.nickname) }}
          aria-hidden
        >
          {avatarInitial(comment.nickname)}
        </div>
        <div className="comment-body">
          <div className="comment-head">
            <span className="comment-name">{comment.nickname}</span>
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
            <button
              type="button"
              className="comment-link-btn"
              onClick={() => startReply({ rootId: comment.id, nickname: comment.nickname, mention: false })}
            >
              {t.blog.commentForm.replyTo.replace('{name}', comment.nickname)}
            </button>
            {token && (
              <button type="button" className="comment-link-btn" onClick={() => handleDelete(comment.id)}>
                {t.blog.commentForm.delete}
              </button>
            )}
            {replies.length > 0 && (
              <span className="comment-count-hint">
                {t.blog.commentForm.repliesCount.replace('{count}', String(replies.length))}
              </span>
            )}
          </div>
          {replies.length > 0 && (
            <div className="comment-replies">
              {replies.map((reply) => renderReply(reply, comment.id))}
            </div>
          )}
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

      <div className="comment-list">{items.map((comment) => renderComment(comment))}</div>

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
            replyMention: t.blog.commentForm.replyMention,
            markdownSyntax: t.blog.commentForm.markdownSyntax,
            submit: t.blog.commentForm.submit,
            loading: t.blog.commentForm.loading,
            nicknamePlaceholder: t.blog.commentForm.nicknamePlaceholder,
            emailPlaceholder: t.blog.commentForm.emailPlaceholder,
            contentPlaceholder: t.blog.commentForm.contentPlaceholder,
            cancelReply: t.blog.commentForm.cancelReply,
            preview: t.blog.commentForm.preview,
            write: t.blog.commentForm.write,
            nicknameRule: t.blog.commentForm.nicknameRule,
            emailInvalid: t.blog.commentForm.emailInvalid,
            emailCommon: t.blog.commentForm.emailCommon,
          }}
        />
      ) : (
        <p className="comment-state">{t.blog.commentForm.serviceUnavailable}</p>
      )}
    </section>
  );
}
