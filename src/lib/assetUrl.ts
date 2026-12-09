import { API_BASE_URL } from './constants';

export function resolveAssetUrl(url: string): string {
    if (!url || /^(https?:|data:|blob:)/.test(url)) return url;
    return `${API_BASE_URL}${url}`;
}

export function resolveContentImageUrl(url: string): string {
    return url.startsWith('/uploads/') ? resolveAssetUrl(url) : url;
}
