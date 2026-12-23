import { useState, useContext, useMemo, useCallback } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { USER_API, POST_API, SERIES_API } from '../lib/api';
import { resolveAssetUrl } from '../lib/assetUrl';
import PageMeta from '../components/PageMeta';
import type { User, PostListWithPagination, Series } from '../types';
import { listSearchParams, parsePageParam, parsePostListPage } from '../features/posts/list';
import { splitTags } from '../features/posts/tags';
import ProfileAvatar from '../components/profile/ProfileAvatar';
import ProfileSkeleton from '../components/profile/ProfileSkeleton';
import ProfileStats from '../components/profile/ProfileStats';
import ProfileTabs, { type ProfileTabName } from '../components/profile/ProfileTabs';
import ProfileTagCloud from '../components/profile/ProfileTagCloud';
import ProfileSeriesSection from '../components/profile/ProfileSeriesSection';
import ProfilePostList from '../components/profile/ProfilePostList';
import { useAvatarUpload } from '../hooks/useAvatarUpload';
import { useViewer } from '../hooks/useViewer';
import { useRemoteData, type RemoteLoad } from '../hooks/useRemoteData';
import './UserProfilePage.css';

const PAGE_SIZE = 10;

function getMemberDays(createdAt: string | undefined): number {
    if (!createdAt) return 0;
    const created = new Date(createdAt);
    if (isNaN(created.getTime())) return 0;
    return Math.max(1, Math.ceil((Date.now() - created.getTime()) / (1000 * 60 * 60 * 24)));
}

export default function UserProfilePage() {
    const { userId } = useParams<{ userId: string }>();
    const { userId: currentUserId, token, ready, setAvatarUrl: setGlobalAvatarUrl } = useContext(AuthContext);
    const viewer = useViewer();
    const [searchParams, setSearchParams] = useSearchParams();
    const page = parsePageParam(searchParams.get('page'));
    const tag: string = searchParams.get('tag') || '';
    const [activeTab, setActiveTab] = useState<ProfileTabName>('posts');

    const loadProfile = useCallback<RemoteLoad<User>>(
        signal => userId && ready ? USER_API.getProfile(userId, { signal }) : null,
        [userId, ready],
    );
    const loadPosts = useCallback<RemoteLoad<PostListWithPagination>>(
        signal => userId && ready ? POST_API.getUserPosts(userId, page, PAGE_SIZE, { signal, tag, token: viewer.token() }) : null,
        [userId, ready, page, tag, viewer],
    );
    const loadSeries = useCallback<RemoteLoad<Series[]>>(
        signal => userId && ready ? SERIES_API.getUserSeries(userId, { signal, token: viewer.token() }) : null,
        [userId, ready, viewer],
    );
    const profileData = useRemoteData(loadProfile, '프로필을 불러오지 못했습니다.');
    const postData = useRemoteData(loadPosts, '글 목록을 불러오지 못했습니다.');
    const seriesData = useRemoteData(loadSeries, '시리즈를 불러오지 못했습니다.');

    const avatar = useAvatarUpload(token, avatarUrl => {
        profileData.setData(previous => previous ? { ...previous, avatar_url: avatarUrl } : previous);
        setGlobalAvatarUrl(avatarUrl);
    });

    const profile = profileData.data;
    const seriesList = seriesData.data ?? [];
    const listPage = useMemo(() => postData.data ? parsePostListPage(postData.data, page, PAGE_SIZE) : null, [postData.data, page]);
    const posts = useMemo(() => listPage?.posts ?? [], [listPage]);
    const totalPosts = listPage?.pagination?.total || posts.length;
    const totalPages = listPage?.pagination?.total_pages || 0;
    const hasMore = listPage?.hasMore ?? false;
    const hasSeries = seriesData.data !== null;
    const loading = profileData.loading || postData.loading || (seriesData.loading && !hasSeries);
    const error = profileData.error ?? postData.error ?? (hasSeries ? null : seriesData.error);

    const isOwner = !!(currentUserId && String(currentUserId) === String(userId));

    const pageTagCounts = useMemo<[string, number][]>(() => {
        const counts: Record<string, number> = {};
        posts.forEach(post => {
            if (post.tags) {
                splitTags(post.tags).forEach(postTag => {
                    counts[postTag] = (counts[postTag] || 0) + 1;
                });
            }
        });
        return Object.entries(counts).sort((first, second) => second[1] - first[1]);
    }, [posts]);

    const handlePrevPage = useCallback(() => {
        setSearchParams(listSearchParams(page - 1, { tag }));
    }, [page, tag, setSearchParams]);

    const handleNextPage = useCallback(() => {
        setSearchParams(listSearchParams(page + 1, { tag }));
    }, [page, tag, setSearchParams]);

    const handleTagClick = useCallback((clickedTag: string) => {
        setSearchParams(tag === clickedTag ? {} : { tag: clickedTag });
    }, [tag, setSearchParams]);

    const handleClearTagFilter = useCallback(() => {
        setSearchParams({});
    }, [setSearchParams]);

    if (loading) return <ProfileSkeleton />;

    if (error) {
        return (
            <div className="profile-page">
                <div className="profile-status profile-error">
                    <p>오류가 발생했습니다: {error}</p>
                    <Link to="/" className="profile-back-link">홈으로 돌아가기</Link>
                </div>
            </div>
        );
    }

    const profileDescription = profile
        ? `${profile.username}님의 Tolelog 프로필 — ${totalPosts}개의 글`
        : undefined;
    const profileOgImage = profile?.avatar_url
        ? resolveAssetUrl(profile.avatar_url)
        : undefined;

    return (
        <div className="profile-page">
            {profile && (
                <PageMeta
                    title={profile.username}
                    description={profileDescription}
                    canonical={`/user/${profile.id}`}
                    ogImage={profileOgImage}
                    ogType="profile"
                />
            )}
            {profile && (
                <div className="profile-info">
                    <ProfileAvatar
                        profile={profile}
                        editable={isOwner}
                        uploading={avatar.uploading}
                        onFileChange={avatar.handleFileChange}
                    />
                    <h1 className="profile-username">{profile.username}</h1>
                    {avatar.error && <p className="profile-avatar-error">{avatar.error}</p>}
                    <ProfileStats postCount={totalPosts} memberDays={getMemberDays(profile.created_at)} seriesCount={seriesList.length} />
                </div>
            )}

            {pageTagCounts.length > 0 && !tag && (
                <ProfileTagCloud tagCounts={pageTagCounts} onSelect={selected => setSearchParams({ tag: selected })} />
            )}

            <ProfileTabs active={activeTab} postCount={totalPosts} seriesCount={seriesList.length} onSelect={setActiveTab} />

            {activeTab === 'series' && (
                <ProfileSeriesSection
                    seriesList={seriesList}
                    isOwner={isOwner}
                    token={token}
                    onSeriesChanged={seriesData.reload}
                />
            )}

            {activeTab === 'posts' && (
                <ProfilePostList
                    posts={posts}
                    totalPosts={totalPosts}
                    page={page}
                    totalPages={totalPages}
                    hasMore={hasMore}
                    tagFilter={tag || null}
                    isOwner={isOwner}
                    profileUsername={profile?.username || ''}
                    onClearTagFilter={handleClearTagFilter}
                    onTagClick={handleTagClick}
                    onPrevPage={handlePrevPage}
                    onNextPage={handleNextPage}
                />
            )}
        </div>
    );
}
