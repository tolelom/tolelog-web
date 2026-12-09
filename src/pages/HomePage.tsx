import { Link, useSearchParams } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { POST_API, SERIES_API, TAG_API, USER_API, type TagInfo } from '../lib/api';
import { BLOG_OWNER_ID } from '../lib/constants';
import { resolveAssetUrl } from '../lib/assetUrl';
import { cachedFetch } from '../lib/api/cache';
import { charCount, SEARCH_QUERY_MAX, SEARCH_QUERY_MIN } from '../lib/api/limits';
import { PostListItem, Series, User } from '../types';
import PageMeta from '../components/PageMeta';
import Pager from '../components/Pager';
import HomePostCard from '../components/home/HomePostCard';
import { listSearchParams, parsePageParam, parsePostListPage } from '../features/posts/list';
import { BlogJsonLd } from '../components/StructuredData';
import { useLatestRef } from '../hooks/useLatestRef';
import './HomePage.css';

const PAGE_SIZE = 10;
// 백엔드 검색은 두 글자 이상만 받는다.
const SEARCH_DEBOUNCE_MS = 300;
const POPULAR_TAG_COUNT = 15;

export default function HomePage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const page = parsePageParam(searchParams.get('page'));
    const tag: string = searchParams.get('tag') || '';
    const searchQuery: string = searchParams.get('q') || '';
    const [searchInput, setSearchInput] = useState(searchQuery);
    const [posts, setPosts] = useState<PostListItem[]>([]);
    const [totalPages, setTotalPages] = useState<number>(0);
    const [hasMore, setHasMore] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [fetchKey, setFetchKey] = useState<number>(0);
    const [seriesList, setSeriesList] = useState<Series[]>([]);
    const [ownerProfile, setOwnerProfile] = useState<User | null>(null);
    const [popularTags, setPopularTags] = useState<TagInfo[]>([]);

    const metaTitle = searchQuery
        ? `"${searchQuery}" 검색 결과`
        : tag
        ? `태그: ${tag}`
        : undefined;
    const metaDescription = searchQuery
        ? `"${searchQuery}"에 대한 글 검색 결과 — Tolelog`
        : tag
        ? `"${tag}" 태그가 달린 글 모음 — Tolelog`
        : undefined;
    const canonicalPath = tag
        ? `/?tag=${encodeURIComponent(tag)}`
        : page > 1
        ? `/?page=${page}`
        : '/';
    // 검색 결과 페이지는 내용이 겹치고 얇아 색인하지 않는다.
    const noindex = !!searchQuery;

    const isPlainHome = page === 1 && !tag && !searchQuery;

    useEffect(() => {
        if (!isPlainHome) { setSeriesList([]); return; }
        const controller = new AbortController();
        SERIES_API.getUserSeries(BLOG_OWNER_ID, { signal: controller.signal })
            .then(res => { if (res.status === 'success') setSeriesList(res.data || []); })
            .catch((err) => console.warn('home: failed to load series:', err));
        return () => controller.abort();
    }, [isPlainHome]);

    useEffect(() => {
        const controller = new AbortController();
        USER_API.getProfile(BLOG_OWNER_ID, { signal: controller.signal })
            .then(res => { if (res.status === 'success') setOwnerProfile(res.data); })
            .catch((err) => console.warn('home: failed to load profile:', err));
        return () => controller.abort();
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        TAG_API.getTags({ signal: controller.signal })
            .then(res => { if (res.status === 'success') setPopularTags((res.data || []).slice(0, POPULAR_TAG_COUNT)); })
            .catch((err) => console.warn('home: failed to load tags:', err));
        return () => controller.abort();
    }, []);

    const trimmedSearch = searchInput.trim();
    const ownQueryRef = useRef(searchQuery);
    const searchLength = charCount(trimmedSearch);
    const searchTooShort = searchLength > 0 && searchLength < SEARCH_QUERY_MIN;
    const searchTooLong = searchLength > SEARCH_QUERY_MAX;

    const searchQueryRef = useLatestRef(searchQuery);

    useEffect(() => {
        const length = charCount(trimmedSearch);
        if (length > SEARCH_QUERY_MAX) return;
        const timer = setTimeout(() => {
            const nextQ = length >= SEARCH_QUERY_MIN ? trimmedSearch : '';
            if (nextQ !== searchQueryRef.current) {
                ownQueryRef.current = nextQ;
                setSearchParams(prev => {
                    const next = new URLSearchParams(prev);
                    if (nextQ) {
                        next.set('q', nextQ);
                    } else {
                        next.delete('q');
                    }
                    next.delete('page');
                    return next;
                });
            }
        }, SEARCH_DEBOUNCE_MS);
        return () => clearTimeout(timer);
    }, [trimmedSearch, setSearchParams, searchQueryRef]);

    // 주소의 q 가 밖에서 바뀌면(뒤로 가기, 검색 지우기 등) 입력창을 맞춘다. 입력창이 바꾼 q 면 사용자가 친 그대로 둔다.
    useEffect(() => {
        if (searchQuery === ownQueryRef.current) return;
        ownQueryRef.current = searchQuery;
        setSearchInput(searchQuery);
    }, [searchQuery]);

    const clearSearch = () => {
        setSearchInput('');
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            next.delete('q');
            next.delete('page');
            return next;
        });
    };

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setError(null);

        const cacheKey = searchQuery ? `search:${searchQuery}:${page}` : `posts:${page}:${tag}`;
        const fetchPromise = cachedFetch(cacheKey, () =>
            searchQuery
                ? POST_API.searchPosts(searchQuery, page, PAGE_SIZE, { signal: controller.signal })
                : POST_API.getPublicPosts(page, PAGE_SIZE, { signal: controller.signal, tag })
        );

        fetchPromise
            .then((res) => {
                const { posts: list, pagination, hasMore: more } = parsePostListPage(res.data, page, PAGE_SIZE);
                setPosts(list);
                if (pagination) setTotalPages(pagination.total_pages || 0);
                setHasMore(more);
                window.scrollTo(0, 0);
            })
            .catch((err: Error) => {
                if (err.name === 'AbortError') return;
                setError(err.message);
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, [page, tag, searchQuery, fetchKey]);

    return (
        <div className="home-page">
            <PageMeta
                title={metaTitle}
                description={metaDescription}
                canonical={canonicalPath}
                noindex={noindex}
            />
            {isPlainHome && <BlogJsonLd />}
            {ownerProfile && (
                <div className="home-profile">
                    {ownerProfile.avatar_url ? (
                        <img
                            src={resolveAssetUrl(ownerProfile.avatar_url)}
                            alt={ownerProfile.username}
                            className="home-profile-avatar"
                        />
                    ) : (
                        <div className="home-profile-avatar-fallback">
                            {ownerProfile.username.charAt(0).toUpperCase()}
                        </div>
                    )}
                    <div className="home-profile-info">
                        <Link to={`/user/${ownerProfile.id}`} className="home-profile-name">
                            {ownerProfile.username}
                        </Link>
                        <div className="home-profile-stats">
                            {seriesList.length > 0 && (
                                <span>시리즈 <span className="home-profile-stat-value">{seriesList.length}</span></span>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {popularTags.length > 0 && !tag && !searchQuery && (
                <div className="home-popular-tags">
                    <h2 className="home-popular-tags-heading">인기 태그</h2>
                    <div className="home-popular-tags-list">
                        {popularTags.map(t => (
                            <button
                                key={t.name}
                                type="button"
                                className="home-popular-tag"
                                onClick={() => setSearchParams({ tag: t.name })}
                                aria-label={`${t.name} 태그로 필터링 (${t.count}개)`}
                            >
                                {t.name} <span className="home-popular-tag-count">{t.count}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="home-search">
                <input
                    type="text"
                    className="home-search-input"
                    placeholder="글 검색..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                />
                {searchTooShort && (
                    <p className="home-search-hint">두 글자 이상 입력해 주세요.</p>
                )}
                {searchTooLong && (
                    <p className="home-search-hint">{SEARCH_QUERY_MAX}자 이하로 입력해 주세요.</p>
                )}
                {searchInput && (
                    <button className="home-search-clear" onClick={clearSearch} aria-label="검색어 지우기">×</button>
                )}
            </div>

            {seriesList.length > 0 && (
                <div className="home-series-section">
                    <h2 className="home-series-heading">시리즈</h2>
                    <div className="home-series-list">
                        {seriesList.map(s => (
                            <Link key={s.id} to={`/series/${s.id}`} className="home-series-card">
                                <span className="home-series-title">{s.title}</span>
                                <span className="home-series-count">{s.post_count}편</span>
                            </Link>
                        ))}
                    </div>
                </div>
            )}

            <div className="home-post-list">
                {loading && (
                    <div className="home-skeleton-list">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="skeleton-card">
                                <div className="skeleton skeleton-text-lg skeleton-w-70p" />
                                <div className="skeleton-meta-row">
                                    <div className="skeleton skeleton-text-sm skeleton-w-60" />
                                    <div className="skeleton skeleton-text-sm skeleton-w-80" />
                                </div>
                                <div className="skeleton skeleton-text skeleton-w-full" />
                                <div className="skeleton skeleton-text skeleton-w-60p" />
                            </div>
                        ))}
                    </div>
                )}

                {error && (
                    <div className="home-status home-error">
                        <p>오류가 발생했습니다: {error}</p>
                        <button className="home-retry-btn" onClick={() => setFetchKey((k: number) => k + 1)}>
                            다시 시도
                        </button>
                    </div>
                )}

                {!loading && !error && posts.length === 0 && (
                    <div className="home-status">
                        <p>{searchQuery ? `'${searchQuery}' 검색 결과가 없습니다.` : tag ? `'${tag}' 태그가 포함된 글이 없습니다.` : '아직 작성된 글이 없습니다.'}</p>
                    </div>
                )}

                {searchQuery && (
                    <div className="home-tag-filter">
                        <span>검색: <strong>{searchQuery}</strong></span>
                        <button className="home-tag-clear" onClick={clearSearch}>×</button>
                    </div>
                )}

                {tag && (
                    <div className="home-tag-filter">
                        <span>태그: <strong>{tag}</strong></span>
                        <button className="home-tag-clear" onClick={() => setSearchParams({})}>×</button>
                    </div>
                )}

                {!loading && !error && posts.map(post => (
                    <HomePostCard
                        key={post.id}
                        post={post}
                        activeTag={tag}
                        onTagClick={(t) => setSearchParams(tag === t ? {} : { tag: t })}
                    />
                ))}

                {!loading && !error && (posts.length > 0 || page > 1) && (
                    <Pager
                        className="home-pagination"
                        page={page}
                        totalPages={totalPages}
                        hasMore={hasMore}
                        onPrev={() => setSearchParams(listSearchParams(page - 1, { tag, q: searchQuery }))}
                        onNext={() => setSearchParams(listSearchParams(page + 1, { tag, q: searchQuery }))}
                    />
                )}
            </div>
        </div>
    );
}
