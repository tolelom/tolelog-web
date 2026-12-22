import { useContext, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, useNavigate, useLocation, useLoaderData, Link } from 'react-router-dom';
import { parsePostSlugId, postPath } from '../features/posts/slug';
import { AuthContext } from '../context/AuthContext';
import { POST_API } from '../lib/api';
import { renderMarkdown } from '../features/markdown';
import { Post, PostListItem } from '../types';
import { useTOC } from '../hooks/useTOC';
import { useSeriesNav } from '../hooks/useSeriesNav';
import { useLike } from '../hooks/useLike';
import { usePostDeletion } from '../hooks/usePostDeletion';
import { useCopyCodeBlock } from '../hooks/useCopyCodeBlock';
import { useKatex } from '../hooks/useKatex';
import { useViewer } from '../hooks/useViewer';
import { useRemoteData, type RemoteLoad } from '../hooks/useRemoteData';
import CommentSection from '../components/post/CommentSection';
import PageMeta from '../components/PageMeta';
import TagChip from '../components/TagChip';
import LikeButton from '../components/post/LikeButton';
import MobileToc from '../components/post/MobileToc';
import PostHeader from '../components/post/PostHeader';
import PostMeta from '../components/post/PostMeta';
import PostSkeleton from '../components/post/PostSkeleton';
import TocList from '../components/post/TocList';
import SeriesNavigation from '../components/post/SeriesNavigation';
import DeletePostModal from '../components/post/DeletePostModal';
import { splitTags } from '../features/posts/tags';
import 'highlight.js/styles/atom-one-dark.css';
import './PostDetailPage.css';

export default function PostDetailPage() {
    const { postId: rawPostId } = useParams<{ postId: string }>();
    const parsed = useMemo(() => parsePostSlugId(rawPostId), [rawPostId]);
    const numericId = parsed ? String(parsed.id) : undefined;
    return <PostDetail key={numericId ?? 'invalid'} numericId={numericId} />;
}

function PostDetail({ numericId }: { numericId: string | undefined }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { userId, token, ready } = useContext(AuthContext);
    const viewer = useViewer();
    const prerenderedMeta = useLoaderData() as PostListItem | null | undefined;
    const loadPost = useCallback<RemoteLoad<Post>>(
        signal => numericId && ready ? POST_API.getPost(numericId, { signal, token: viewer.token() }) : null,
        [numericId, ready, viewer],
    );
    const { data: post, loading, error: loadError } = useRemoteData(loadPost, '글 로드에 실패했습니다.');
    const isLoading = numericId ? loading : false;
    const error = numericId ? loadError : '잘못된 게시글 주소입니다.';
    const contentRef = useRef<HTMLDivElement | null>(null);

    const { toc, activeTocId, mobileTocOpen, setMobileTocOpen } = useTOC(post?.content ?? null);
    const { seriesNav, seriesTocOpen, seriesDetail, toggleSeriesToc } = useSeriesNav(numericId);
    const { liked, likeCount, likeLoading, handleLike } = useLike(numericId, post?.like_count || 0);
    const deletion = usePostDeletion(numericId, token);

    const katex = useKatex();
    const renderedHtml = useMemo(
        () => ({ __html: post ? renderMarkdown(post.content, katex) : '' }),
        [post, katex],
    );

    useCopyCodeBlock(contentRef, !!post);

    useEffect(() => {
        if (!post) return;
        const canonical = postPath({ id: post.id, title: post.title });
        if (location.pathname !== canonical) {
            navigate(canonical + location.search + location.hash, { replace: true });
        }
    }, [post, location.pathname, location.search, location.hash, navigate]);

    if (isLoading) {
        return (
            <div className="post-detail-page">
                {prerenderedMeta && (
                    <PageMeta
                        title={prerenderedMeta.title}
                        description={prerenderedMeta.excerpt}
                        canonical={postPath(prerenderedMeta)}
                        ogType="article"
                        article={{
                            publishedTime: prerenderedMeta.created_at,
                            modifiedTime: prerenderedMeta.updated_at,
                            author: prerenderedMeta.author,
                            tags: prerenderedMeta.tags ? splitTags(prerenderedMeta.tags) : undefined,
                        }}
                    />
                )}
                <PostSkeleton />
            </div>
        );
    }

    if (error || !post) {
        return (
            <div className="post-detail-page">
                <div className="error-container">
                    <h2>오류</h2>
                    <p>{error || '글을 찾을 수 없습니다.'}</p>
                    <Link to="/" className="back-link">글 목록으로 돌아가기</Link>
                </div>
            </div>
        );
    }

    const isOwner = userId && userId === post.user_id;
    const tagList = post.tags ? splitTags(post.tags) : [];

    return (
        <div className="post-detail-page">
            <PostMeta post={post} />
            {toc.length > 0 && (
                <nav className="toc-panel" aria-label="목차">
                    <p className="toc-title">목차</p>
                    <TocList items={toc} activeId={activeTocId} className="toc-list" />
                </nav>
            )}
            <article className="post-article">
                <nav className="post-breadcrumb">
                    <Link to="/" className="breadcrumb-link">홈</Link>
                    <span className="breadcrumb-sep">/</span>
                    <span className="breadcrumb-current">{post.title}</span>
                </nav>

                <PostHeader post={post} />

                {post.tags && (
                    <div className="post-tags">
                        {tagList.map((t: string) => (
                            <TagChip key={t} tag={t} onClick={() => navigate(`/?tag=${encodeURIComponent(t)}`)} />
                        ))}
                    </div>
                )}

                {toc.length > 0 && (
                    <MobileToc items={toc} activeId={activeTocId} open={mobileTocOpen} onOpenChange={setMobileTocOpen} />
                )}

                <div ref={contentRef} className="post-content markdown-content md-body" dangerouslySetInnerHTML={renderedHtml} />

                <LikeButton liked={liked} count={likeCount} loading={likeLoading} loggedIn={!!token} onToggle={handleLike} />

                {seriesNav && (
                    <SeriesNavigation
                        nav={seriesNav}
                        currentPostId={post.id}
                        tocOpen={seriesTocOpen}
                        detail={seriesDetail}
                        onToggleToc={toggleSeriesToc}
                    />
                )}

                {isOwner && (
                    <div className="post-actions">
                        <Link to={`/editor/${post.id}`} className="btn-edit">수정</Link>
                        <button className="btn-delete" onClick={deletion.ask}>삭제</button>
                        {deletion.error && <span className="delete-error">{deletion.error}</span>}
                    </div>
                )}

                <CommentSection postId={post.id} />

                {deletion.confirming && (
                    <DeletePostModal isDeleting={deletion.deleting} onConfirm={deletion.confirm} onCancel={deletion.cancel} />
                )}
            </article>
        </div>
    );
}
