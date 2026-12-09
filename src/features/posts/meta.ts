import { POST_API } from '../../lib/api';
import type { PostListItem } from '../../types';

const PAGE_SIZE = 100;
const MAX_PAGES = 50;

let listPromise: Promise<PostListItem[]> | null = null;

async function fetchPublicPostList(): Promise<PostListItem[]> {
    const posts: PostListItem[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
        const body = await POST_API.getPublicPosts(page, PAGE_SIZE).catch(() => null);
        if (!body) break;
        posts.push(...(body.data?.posts ?? []));
        if (page >= (body.data?.pagination?.total_pages ?? 0)) break;
    }
    return posts;
}

export async function findPublicPostMeta(postId: number): Promise<PostListItem | null> {
    listPromise ??= fetchPublicPostList().catch(() => []);
    const posts = await listPromise;
    return posts.find(p => p.id === postId) ?? null;
}
