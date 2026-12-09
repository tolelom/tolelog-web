import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const subscribers = new Set<() => void>();
let loaded: { renderToString: () => string } | null = null;

vi.mock('../../features/markdown', () => ({
    loadedKatex: () => loaded,
    subscribeKatex: (onLoad: () => void) => {
        subscribers.add(onLoad);
        return () => subscribers.delete(onLoad);
    },
}));

import { useKatex } from '../useKatex';

describe('useKatex', () => {
    beforeEach(() => {
        subscribers.clear();
        loaded = null;
    });

    it('has no KaTeX until it is loaded, then hands out the loaded module', () => {
        const { result } = renderHook(() => useKatex());
        expect(result.current).toBeNull();

        const katex = { renderToString: () => '' };
        act(() => {
            loaded = katex;
            subscribers.forEach(onLoad => onLoad());
        });
        expect(result.current).toBe(katex);
    });

    it('stops listening when unmounted', () => {
        const { unmount } = renderHook(() => useKatex());
        expect(subscribers.size).toBe(1);
        unmount();
        expect(subscribers.size).toBe(0);
    });
});
