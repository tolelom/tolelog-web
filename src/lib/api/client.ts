import { API_BASE_URL } from '../constants';
import { notify } from '../notify';
import { expireSession, readSession, storeRefreshedTokens } from '../session';
import type { SuccessResponse, AuthData } from '../../types';

export interface ApiError extends Error {
    status?: number;
}

const EXPIRY_MARGIN_SECONDS = 10;

async function doRefresh(): Promise<string | null> {
    const usedRefreshToken = readSession().refreshToken;
    if (!usedRefreshToken) return null;

    try {
        const response = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: usedRefreshToken }),
        });
        if (!response.ok) throw new Error(`refresh failed (${response.status})`);

        const data: SuccessResponse<AuthData> = await response.json();
        const tokens = { token: data.data.access_token, refreshToken: data.data.refresh_token };
        return storeRefreshedTokens(usedRefreshToken, tokens) ? tokens.token : null;
    } catch {
        expireSession(usedRefreshToken);
        return null;
    }
}

let refreshInFlight: Promise<string | null> | null = null;

function refreshAccessToken(): Promise<string | null> {
    if (!refreshInFlight) {
        refreshInFlight = doRefresh().finally(() => {
            refreshInFlight = null;
        });
    }
    return refreshInFlight;
}

function isExpired(token: string): boolean {
    try {
        const payload = token.split('.')[1];
        const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
        const exp = (JSON.parse(json) as { exp?: number }).exp;
        return typeof exp === 'number' && exp - EXPIRY_MARGIN_SECONDS <= Date.now() / 1000;
    } catch {
        return false;
    }
}

async function usableToken(token: string): Promise<string | null> {
    return isExpired(token) ? refreshAccessToken() : token;
}

export type AuthMode = 'none' | 'optional' | 'required';

export interface RequestOptions {
    method?: string;
    auth?: AuthMode;
    token?: string | null;
    json?: unknown;
    formData?: FormData;
    signal?: AbortSignal;
    errorMessage?: string;
}

function apiError(message: string, status: number): ApiError {
    const err: ApiError = new Error(message);
    err.status = status;
    return err;
}

function sessionExpired(): ApiError {
    notify.error('세션이 만료되었습니다. 다시 로그인해주세요.');
    return apiError('인증이 만료되었습니다', 401);
}

function send(path: string, options: RequestOptions, token: string | null): Promise<Response> {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    let body: BodyInit | undefined;
    if (options.formData) {
        body = options.formData;
    } else if (options.json !== undefined) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(options.json);
    }
    return fetch(`${API_BASE_URL}${path}`, { method: options.method ?? 'GET', headers, body, signal: options.signal });
}

async function readBody<T>(response: Response, options: RequestOptions): Promise<T> {
    if (!response.ok) {
        const data: { message?: string } = await response.json().catch(() => ({}));
        const fallback = `${options.errorMessage ?? '요청에 실패했습니다'} (${response.status})`;
        throw apiError(data.message || fallback, response.status);
    }
    if (response.status === 204) return { status: 'success', data: null } as T;
    return response.json();
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const auth = options.auth ?? 'none';

    if (auth === 'required') {
        if (!options.token) throw apiError('로그인이 필요합니다', 401);
        const token = await usableToken(options.token);
        if (!token) throw sessionExpired();
        const response = await send(path, options, token);
        if (response.status !== 401) return readBody<T>(response, options);
        const retryToken = await refreshAccessToken();
        if (!retryToken) throw sessionExpired();
        return readBody<T>(await send(path, options, retryToken), options);
    }

    const token = auth === 'optional' && options.token ? await usableToken(options.token) : null;
    return readBody<T>(await send(path, options, token), options);
}
