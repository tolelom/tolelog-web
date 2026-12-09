import { request } from './client';
import type { SuccessResponse, CreatePostRequest, Post, PostListItem, PostListWithPagination, UpdatePostRequest } from '../../types';

function pageParams(page: number, pageSize: number, tag?: string): URLSearchParams {
    const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
    if (tag) params.append('tag', tag);
    return params;
}

export const POST_API = {
    getPublicPosts: async (
        page: number = 1,
        pageSize: number = 10,
        { signal, tag }: { signal?: AbortSignal; tag?: string } = {}
    ): Promise<SuccessResponse<PostListWithPagination>> => {
        return request(`/api/v1/posts?${pageParams(page, pageSize, tag)}`, { signal, errorMessage: '글 목록을 불러오지 못했습니다' });
    },

    getPost: async (
        postId: number | string,
        { signal, token }: { signal?: AbortSignal; token?: string } = {}
    ): Promise<SuccessResponse<Post>> => {
        return request(`/api/v1/posts/${postId}`, { auth: 'optional', token, signal, errorMessage: '글을 불러오지 못했습니다' });
    },

    getUserPosts: async (
        userId: number | string,
        page: number = 1,
        pageSize: number = 10,
        { signal, tag, token }: { signal?: AbortSignal; tag?: string; token?: string } = {}
    ): Promise<SuccessResponse<PostListWithPagination>> => {
        return request(`/api/v1/users/${userId}/posts?${pageParams(page, pageSize, tag)}`, {
            auth: 'optional', token, signal, errorMessage: '사용자 글 목록을 불러오지 못했습니다',
        });
    },

    searchPosts: async (
        query: string,
        page: number = 1,
        pageSize: number = 10,
        { signal }: { signal?: AbortSignal } = {}
    ): Promise<SuccessResponse<PostListWithPagination>> => {
        const params = new URLSearchParams({ q: query, page: String(page), page_size: String(pageSize) });
        return request(`/api/v1/posts/search?${params}`, { signal, errorMessage: '검색에 실패했습니다' });
    },

    createPost: async (title: string, content: string, isPublic: boolean = true, token: string, tags: string = ''): Promise<SuccessResponse<Post>> => {
        return request('/api/v1/posts', { method: 'POST', auth: 'required', token, json: { title, content, is_public: isPublic, tags } satisfies CreatePostRequest });
    },

    // 발행과 발행된 글의 수정 저장은 published 를 보낸다. 초안을 draft 로 남기려면 saveDraft 를 쓴다.
    updatePost: async (postId: number | string, title: string, content: string, isPublic: boolean = true, token: string, tags: string = ''): Promise<SuccessResponse<Post>> => {
        return request(`/api/v1/posts/${postId}`, {
            method: 'PUT', auth: 'required', token, json: { title, content, is_public: isPublic, tags, status: 'published' } satisfies UpdatePostRequest,
        });
    },

    deletePost: async (postId: number | string, token: string): Promise<SuccessResponse<null>> => {
        return request(`/api/v1/posts/${postId}`, { method: 'DELETE', auth: 'required', token });
    },

    getDrafts: async (token: string, { signal }: { signal?: AbortSignal } = {}): Promise<SuccessResponse<PostListItem[]>> => {
        return request('/api/v1/drafts', { auth: 'required', token, signal });
    },

    createDraft: async (title: string, content: string, tags: string, token: string): Promise<SuccessResponse<Post>> => {
        return request('/api/v1/posts', {
            method: 'POST', auth: 'required', token, json: { title, content, is_public: false, tags, status: 'draft' } satisfies CreatePostRequest,
        });
    },

    // isPublic 을 빼면 백엔드는 저장된 공개 설정을 그대로 둔다(PUT 은 보낸 필드만 바꾼다).
    saveDraft: async (postId: number | string, title: string, content: string, tags: string, token: string, isPublic?: boolean): Promise<SuccessResponse<Post>> => {
        const json: UpdatePostRequest = isPublic === undefined
            ? { title, content, tags, status: 'draft' }
            : { title, content, tags, is_public: isPublic, status: 'draft' };
        return request(`/api/v1/posts/${postId}`, { method: 'PUT', auth: 'required', token, json });
    },
};
