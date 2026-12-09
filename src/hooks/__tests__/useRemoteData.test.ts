import { describe, it, expect, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useRemoteData, type RemoteLoad } from '../useRemoteData';

function abortError(): Error {
    const error = new Error('aborted');
    error.name = 'AbortError';
    return error;
}

describe('useRemoteData', () => {
    it('shows loading, then the data of a successful response', async () => {
        const load: RemoteLoad<string> = async () => ({ data: '글' });
        const { result } = renderHook(() => useRemoteData(load, '실패'));
        expect(result.current.loading).toBe(true);
        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current.data).toBe('글');
        expect(result.current.error).toBeNull();
    });

    it('shows the failure message when the request fails with something other than an Error', async () => {
        const load: RemoteLoad<string> = () => Promise.reject('down');
        const { result } = renderHook(() => useRemoteData(load, '불러오지 못했습니다.'));
        await waitFor(() => expect(result.current.error).toBe('불러오지 못했습니다.'));
        expect(result.current.loading).toBe(false);
    });

    it('does not show an error when the request is cancelled', async () => {
        const load: RemoteLoad<string> = (signal) => new Promise((_, reject) => {
            signal.addEventListener('abort', () => reject(abortError()));
        });
        const { result, unmount } = renderHook(() => useRemoteData(load, '실패'));
        unmount();
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(result.current.error).toBeNull();
    });

    it('keeps loading without requesting while the load is skipped', () => {
        const load = vi.fn<RemoteLoad<string>>(() => null);
        const { result } = renderHook(() => useRemoteData(load, '실패'));
        expect(result.current.loading).toBe(true);
        expect(result.current.data).toBeNull();
    });

    it('reloads on demand and resolves once the new data is in', async () => {
        let count = 0;
        const load: RemoteLoad<number> = async () => ({ data: ++count });
        const { result } = renderHook(() => useRemoteData(load, '실패'));
        await waitFor(() => expect(result.current.data).toBe(1));
        await act(() => result.current.reload());
        expect(result.current.data).toBe(2);
    });

    it('keeps the last data when a reload fails so the page can decide what to show', async () => {
        let fail = false;
        const load: RemoteLoad<string> = async () => {
            if (fail) throw new Error('down');
            return { data: '처음' };
        };
        const { result } = renderHook(() => useRemoteData(load, '실패'));
        await waitFor(() => expect(result.current.data).toBe('처음'));
        fail = true;
        await act(() => result.current.reload());
        expect(result.current.data).toBe('처음');
        expect(result.current.error).toBe('down');
    });

    it('lets the page change the loaded data in place', async () => {
        const load: RemoteLoad<string[]> = async () => ({ data: ['a', 'b'] });
        const { result } = renderHook(() => useRemoteData(load, '실패'));
        await waitFor(() => expect(result.current.data).toEqual(['a', 'b']));
        act(() => result.current.setData(previous => previous && [...previous].reverse()));
        expect(result.current.data).toEqual(['b', 'a']);
    });
});
