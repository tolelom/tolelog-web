import { useState, useContext, useCallback, memo } from 'react';
import { Link } from 'react-router-dom';
import { notify as toast } from '../../lib/notify';
import { AuthContext } from '../../context/AuthContext';
import { COMMENT_API } from '../../lib/api';
import { resolveAssetUrl } from '../../lib/assetUrl';
import { formatDate } from '../../lib/format';
import { COMMENT_MAX } from '../../lib/api/limits';
import type { CommentListResponse } from '../../types';
import { errorMessage } from '../../lib/errorMessage';
import { useRemoteData, type RemoteLoad } from '../../hooks/useRemoteData';
import './CommentSection.css';

interface CommentSectionProps {
    postId: number;
}

export default memo(function CommentSection({ postId }: CommentSectionProps) {
    const { token, userId, ready } = useContext(AuthContext);
    const [content, setContent] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    const loadComments = useCallback<RemoteLoad<CommentListResponse>>(
        signal => ready ? COMMENT_API.getComments(postId, { signal, token: token ?? undefined }) : null,
        [postId, token, ready],
    );
    const { data, error: loadError, reload: reloadComments } = useRemoteData(loadComments, '댓글을 불러오지 못했습니다.');
    const comments = data?.comments ?? [];
    const total = data?.total ?? 0;

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!token || !content.trim()) return;

        setIsSubmitting(true);
        setError('');
        try {
            await COMMENT_API.createComment(postId, content.trim(), token);
            setContent('');
            await reloadComments();
            toast.success('댓글을 작성했습니다.');
        } catch (err: unknown) {
            setError(errorMessage(err, '댓글 작성에 실패했습니다.'));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (commentId: number) => {
        if (!token) return;
        try {
            await COMMENT_API.deleteComment(postId, commentId, token);
            await reloadComments();
            toast.success('댓글을 삭제했습니다.');
        } catch (err: unknown) {
            setError(errorMessage(err, '댓글 삭제에 실패했습니다.'));
        }
    };

    return (
        <section className="comment-section">
            <h3 className="comment-title">
                댓글<span className="comment-count">{total}</span>
            </h3>

            {token ? (
                <form className="comment-form" onSubmit={handleSubmit}>
                    <textarea
                        className="comment-textarea"
                        placeholder="댓글을 작성해주세요..."
                        value={content}
                        onChange={(event) => setContent(event.target.value)}
                        maxLength={COMMENT_MAX}
                    />
                    <div className="comment-submit-row">
                        <button
                            type="submit"
                            className="comment-submit-btn"
                            disabled={isSubmitting || !content.trim()}
                        >
                            {isSubmitting ? '작성 중...' : '댓글 작성'}
                        </button>
                    </div>
                    {error && <p className="comment-error">{error}</p>}
                </form>
            ) : (
                <div className="comment-login-prompt">
                    <Link to="/login">로그인</Link>하고 댓글을 남겨보세요.
                </div>
            )}

            {loadError ? (
                <div className="comment-load-error" role="alert">
                    <p>{loadError}</p>
                    <button type="button" className="comment-retry-btn" onClick={reloadComments}>
                        다시 시도
                    </button>
                </div>
            ) : comments.length === 0 ? (
                <p className="comment-empty">아직 댓글이 없습니다.</p>
            ) : (
                <div className="comment-list">
                    {comments.map((comment) => (
                        <div key={comment.id} className="comment-item">
                            <div className="comment-header">
                                <div className="comment-avatar" aria-hidden="true">
                                    {comment.avatar_url ? (
                                        <img src={resolveAssetUrl(comment.avatar_url)} alt="" />
                                    ) : (
                                        comment.author.charAt(0).toUpperCase()
                                    )}
                                </div>
                                <span className="comment-author">{comment.author}</span>
                                <span className="comment-date">{formatDate(comment.created_at)}</span>
                                {userId === comment.user_id && (
                                    <div className="comment-actions">
                                        <button
                                            className="comment-delete-btn"
                                            onClick={() => handleDelete(comment.id)}
                                            aria-label={`${comment.author}의 댓글 삭제`}
                                        >
                                            삭제
                                        </button>
                                    </div>
                                )}
                            </div>
                            <div className="comment-content">{comment.content}</div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
});
