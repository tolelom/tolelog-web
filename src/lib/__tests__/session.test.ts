import { describe, it, expect, vi, beforeEach } from 'vitest';
import { STORAGE_KEYS } from '../constants';
import { NO_SESSION, endSession, expireSession, readSession, startSession, storeRefreshedTokens, subscribeSession, updateAvatarUrl } from '../session';

const signedIn = { token: 'access', refreshToken: 'refresh', username: 'tolelom', userId: 1, avatarUrl: '/a.png' };

describe('session', () => {
    beforeEach(() => localStorage.clear());

    it('reads nobody when nothing is stored', () => {
        expect(readSession()).toEqual(NO_SESSION);
    });

    it('keeps a signed-in session across page loads', () => {
        startSession(signedIn);
        expect(readSession()).toEqual(signedIn);
        expect(localStorage.getItem(STORAGE_KEYS.TOKEN)).toBe('access');
    });

    it('hands out the same object while nothing changed so React does not re-render', () => {
        startSession(signedIn);
        expect(readSession()).toBe(readSession());
    });

    it('tells subscribers when the session changes, including from another tab', () => {
        const onChange = vi.fn();
        const unsubscribe = subscribeSession(onChange);
        startSession(signedIn);
        window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEYS.TOKEN }));
        expect(onChange).toHaveBeenCalledTimes(2);
        unsubscribe();
    });

    it('stores refreshed tokens for the session that asked for them', () => {
        startSession(signedIn);
        expect(storeRefreshedTokens('refresh', { token: 'new-access', refreshToken: 'new-refresh' })).toBe(true);
        expect(readSession()).toMatchObject({ token: 'new-access', refreshToken: 'new-refresh', username: 'tolelom' });
    });

    it('drops tokens that arrive after the visitor signed out, so a reload does not sign them back in', () => {
        startSession(signedIn);
        endSession();
        expect(storeRefreshedTokens('refresh', { token: 'late-access', refreshToken: 'late-refresh' })).toBe(false);
        expect(localStorage.getItem(STORAGE_KEYS.TOKEN)).toBeNull();
        expect(readSession()).toEqual(NO_SESSION);
    });

    it('expires the session whose refresh failed', () => {
        startSession(signedIn);
        expireSession('refresh');
        expect(readSession()).toEqual(NO_SESSION);
    });

    it('does not sign out a newer session when an older session fails to refresh', () => {
        startSession(signedIn);
        endSession();
        startSession({ ...signedIn, token: 'second-access', refreshToken: 'second-refresh' });
        expireSession('refresh');
        expect(readSession()).toMatchObject({ token: 'second-access' });
    });

    it('changes only the avatar of the signed-in user', () => {
        startSession(signedIn);
        updateAvatarUrl('/b.png');
        expect(readSession()).toEqual({ ...signedIn, avatarUrl: '/b.png' });
    });

    it('treats a broken stored user as nobody signed in', () => {
        localStorage.setItem(STORAGE_KEYS.TOKEN, 'access');
        localStorage.setItem(STORAGE_KEYS.USER, 'not valid json');
        expect(readSession()).toMatchObject({ username: null, userId: null });
    });
});
