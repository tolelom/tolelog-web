import { useSearchParams } from 'react-router-dom';
import { useEffect, useCallback } from 'react';
import { POST_API, SERIES_API, TAG_API, USER_API, type TagInfo } from '../lib/api';
import { BLOG_OWNER_ID } from '../lib/constants';
import { cachedFetch } from '../lib/api/cache';
import type { PostListWithPagination, Series, User } from '../types';
import PageMeta from '../components/PageMeta';
import Pager from '../components/Pager';
import ActiveFilter from '../components/home/ActiveFilter';
import HomePostCard from '../components/home/HomePostCard';
import HomePostListSkeleton from '../components/home/HomePostListSkeleton';
import HomeProfile from '../components/home/HomeProfile';
import HomeSearch from '../components/home/HomeSearch';
import HomeSeries from '../components/home/HomeSeries';
import PopularTags from '../components/home/PopularTags';
import { listSearchParams, parsePageParam, parsePostListPage } from '../features/posts/list';
import { BlogJsonLd } from '../components/StructuredData';
import { useSearchInput } from '../hooks/useSearchInput';
import { useBackgroundData, type BackgroundLoad } from '../hooks/useBackgroundData';
import { useRemoteData, type RemoteLoad } from '../hooks/useRemoteData';
import './HomePage.css';

const PAGE_SIZE = 10;
const POPULAR_TAG_COUNT = 15;

const loadOwnerProfile: BackgroundLoad<User> = signal => USER_API.getProfile(BLOG_OWNER_ID, { signal });
const loadTags: BackgroundLoad<TagInfo[]> = signal => TAG_API.getTags({ signal });

export default function HomePage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const page = parsePageParam(searchParams.get('page'));
    const tag: string = searchParams.get('tag') || '';
    const searchQuery: string = searchParams.get('q') || '';
    const { searchInput, setSearchInput, clearSearch } = useSearchInput(searchQuery, setSearchParams);

    const isPlainHome = page === 1 && !tag && !searchQuery;

    const loadSeries = useCallback<BackgroundLoad<Series[]>>(
        signal => isPlainHome ? SERIES_API.getUserSeries(BLOG_OWNER_ID, { signal }) : null,
        [isPlainHome],
    );
    const seriesList = useBackgroundData(loadSeries, 'home series') ?? [];
    const ownerProfile = useBackgroundData(loadOwnerProfile, 'home profile');
    const popularTags = (useBackgroundData(loadTags, 'home tags') ?? []).slice(0, POPULAR_TAG_COUNT);

    const loadPosts = useCallback<RemoteLoad<PostListWithPagination>>(
        signal => searchQuery
            ? cachedFetch(`search:${searchQuery}:${page}`, () => POST_API.searchPosts(searchQuery, page, PAGE_SIZE, { signal }))
            : cachedFetch(`posts:${page}:${tag}`, () => POST_API.getPublicPosts(page, PAGE_SIZE, { signal, tag })),
        [page, tag, searchQuery],
    );
    const { data: postList, loading, error, reload: reloadPosts } = useRemoteData(loadPosts, '글 목록을 불러오지 못했습니다.');
    const listPage = postList ? parsePostListPage(postList, page, PAGE_SIZE) : null;
    const posts = listPage?.posts ?? [];
    const totalPages = listPage?.pagination?.total_pages || 0;
    const hasMore = listPage?.hasMore ?? false;

    useEffect(() => {
        if (postList) window.scrollTo(0, 0);
    }, [postList]);

    return (
        <div className="home-page">
            <PageMeta {...listMeta(page, tag, searchQuery)} />
            {isPlainHome && <BlogJsonLd />}
            {ownerProfile && <HomeProfile profile={ownerProfile} seriesCount={seriesList.length} />}

            {popularTags.length > 0 && !tag && !searchQuery && (
                <PopularTags tags={popularTags} onSelect={selected => setSearchParams({ tag: selected })} />
            )}

            <HomeSearch value={searchInput} onChange={setSearchInput} onClear={clearSearch} />

            {seriesList.length > 0 && <HomeSeries seriesList={seriesList} />}

            <div className="home-post-list">
                {loading && <HomePostListSkeleton />}

                {error && (
                    <div className="home-status home-error">
                        <p>오류가 발생했습니다: {error}</p>
                        <button className="home-retry-btn" onClick={reloadPosts}>
                            다시 시도
                        </button>
                    </div>
                )}

                {!loading && !error && posts.length === 0 && (
                    <div className="home-status">
                        <p>{emptyListMessage(tag, searchQuery)}</p>
                    </div>
                )}

                {searchQuery && <ActiveFilter label="검색" value={searchQuery} onClear={clearSearch} />}
                {tag && <ActiveFilter label="태그" value={tag} onClear={() => setSearchParams({})} />}

                {!loading && !error && posts.map(post => (
                    <HomePostCard
                        key={post.id}
                        post={post}
                        activeTag={tag}
                        onTagClick={(clickedTag) => setSearchParams(tag === clickedTag ? {} : { tag: clickedTag })}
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

function listMeta(page: number, tag: string, searchQuery: string) {
    const canonical = listCanonical(page, tag);
    if (searchQuery) {
        return {
            title: `"${searchQuery}" 검색 결과`,
            description: `"${searchQuery}"에 대한 글 검색 결과 — Tolelog`,
            canonical,
            noindex: true,
        };
    }
    if (tag) {
        return { title: `태그: ${tag}`, description: `"${tag}" 태그가 달린 글 모음 — Tolelog`, canonical, noindex: false };
    }
    return { canonical, noindex: false };
}

function listCanonical(page: number, tag: string): string {
    if (tag) return `/?tag=${encodeURIComponent(tag)}`;
    return page > 1 ? `/?page=${page}` : '/';
}

function emptyListMessage(tag: string, searchQuery: string): string {
    if (searchQuery) return `'${searchQuery}' 검색 결과가 없습니다.`;
    if (tag) return `'${tag}' 태그가 포함된 글이 없습니다.`;
    return '아직 작성된 글이 없습니다.';
}
