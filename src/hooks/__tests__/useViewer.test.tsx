import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { AuthContext, type AuthContextType } from '../../context/AuthContext';
import { useViewer } from '../useViewer';

function auth(userId: number | null, token: string | null): AuthContextType {
    return { token, refreshToken: null, username: null, userId, avatarUrl: null, ready: true, login: () => {}, logout: () => {}, setAvatarUrl: () => {} };
}

function renderViewer(initial: AuthContextType) {
    let value = initial;
    const wrapper = ({ children }: { children: ReactNode }) => <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
    const rendered = renderHook(() => useViewer(), { wrapper });
    return { ...rendered, switchTo: (next: AuthContextType) => { value = next; rendered.rerender(); } };
}

describe('useViewer', () => {
    it('stays the same viewer when only the token is refreshed, but hands out the new token', () => {
        const { result, switchTo } = renderViewer(auth(1, 'old'));
        const before = result.current;
        switchTo(auth(1, 'new'));
        expect(result.current).toBe(before);
        expect(result.current.token()).toBe('new');
    });

    it('becomes a new viewer when a different user signs in', () => {
        const { result, switchTo } = renderViewer(auth(1, 'one'));
        const before = result.current;
        switchTo(auth(2, 'two'));
        expect(result.current).not.toBe(before);
        expect(result.current.id).toBe(2);
    });
});
