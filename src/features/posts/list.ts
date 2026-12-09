import type { PostListItem, Pagination, PostListWithPagination } from '../../types';

export interface PostListPage {
    posts: PostListItem[];
    pagination?: Pagination;
    hasMore: boolean;
}

export function parsePostListPage(
    data: PostListItem[] | PostListWithPagination,
    page: number,
    pageSize: number,
): PostListPage {
    const posts = Array.isArray(data) ? data : data.posts || [];
    const pagination = Array.isArray(data) ? undefined : data.pagination;
    const hasMore = pagination ? page < pagination.total_pages : posts.length === pageSize;
    return { posts, pagination, hasMore };
}

export function parsePageParam(value: string | null): number {
    const page = parseInt(value ?? '', 10);
    return Number.isFinite(page) && page > 1 ? page : 1;
}

export function listSearchParams(page: number, filters: Record<string, string>): Record<string, string> {
    const params: Record<string, string> = {};
    for (const [key, value] of Object.entries(filters)) {
        if (value) params[key] = value;
    }
    if (page > 1) params.page = String(page);
    return params;
}
