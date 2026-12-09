import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useBackgroundData, type BackgroundLoad } from '../useBackgroundData';

function abortError(): Error {
    const error = new Error('aborted');
    error.name = 'AbortError';
    return error;
}

describe('useBackgroundData', () => {
    afterEach(() => vi.restoreAllMocks());

    it('returns the data of a successful response', async () => {
        const load: BackgroundLoad<string[]> = async () => ({ status: 'success', data: ['react'] });
        const { result } = renderHook(() => useBackgroundData(load, 'tags'));
        await waitFor(() => expect(result.current).toEqual(['react']));
    });

    it('stays empty and only warns when the request fails', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const load: BackgroundLoad<string[]> = async () => { throw new Error('down'); };
        const { result } = renderHook(() => useBackgroundData(load, 'tags'));
        await waitFor(() => expect(warn).toHaveBeenCalledWith('tags: failed to load:', expect.any(Error)));
        expect(result.current).toBeNull();
    });

    it('does not warn when the request is cancelled because the page went away', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const load: BackgroundLoad<string[]> = (signal) => new Promise((_, reject) => {
            signal.addEventListener('abort', () => reject(abortError()));
        });
        const { unmount } = renderHook(() => useBackgroundData(load, 'tags'));
        unmount();
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(warn).not.toHaveBeenCalled();
    });

    it('loads nothing while the load is skipped', () => {
        const { result } = renderHook(() => useBackgroundData<string[]>(() => null, 'tags'));
        expect(result.current).toBeNull();
    });
});
