import type { components } from './api.gen';

// 백엔드 API 의 요청·응답 모양은 api.gen.ts(tolelog-api Swagger 에서 생성)를 따른다.
type Schemas = components['schemas'];

export type SuccessResponse<T> = Omit<Schemas['dto.SuccessResponse'], 'data'> & { data: T };
export type ErrorResponse = Schemas['dto.ErrorResponse'];

export type AuthData = Schemas['dto.AuthDataResponse'];
export type User = Schemas['dto.UserResponse'];
export type AvatarUpload = Schemas['dto.AvatarResponse'];
export type ImageUpload = Schemas['dto.ImageUploadResponse'];
export type MessageData = Schemas['dto.MessageResponse'];

export type Post = Schemas['dto.PostResponse'];
export type PostListItem = Schemas['dto.PostListResponse'];
export type Pagination = Schemas['dto.Pagination'];
export type PostListWithPagination = Schemas['dto.PostListWithPagination'];
export type LikeToggle = Schemas['dto.LikeToggleResponse'];
export type LikeStatus = Schemas['dto.LikeStatusResponse'];

export type Comment = Schemas['dto.CommentResponse'];
export type CommentListResponse = Schemas['dto.CommentListResponse'];

export type Series = Schemas['dto.SeriesResponse'];
export type SeriesPostItem = Schemas['dto.SeriesPostItem'];
export type SeriesDetail = Schemas['dto.SeriesDetailResponse'];
export type SeriesNav = Schemas['dto.SeriesNavResponse'];
export type SeriesInfo = Schemas['dto.SeriesInfo'];

export type TagList = Schemas['dto.TagListResponse'];

export type CreatePostRequest = Schemas['dto.CreatePostRequest'];
export type UpdatePostRequest = Schemas['dto.UpdatePostRequest'];
