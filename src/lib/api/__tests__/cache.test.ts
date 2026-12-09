import { describe, it, expect, beforeEach } from 'vitest';
import { clearCache, getCached, invalidatePostCaches, setCache } from '../cache';

describe('invalidatePostCaches', () => {
    beforeEach(() => clearCache());

    it('drops cached post lists and search results so a saved or deleted post shows up at once', () => {
        setCache('posts:page=1', ['old']);
        setCache('search:q=react', ['old']);
        setCache('series:1', ['kept']);

        invalidatePostCaches();

        expect(getCached('posts:page=1')).toBeNull();
        expect(getCached('search:q=react')).toBeNull();
        expect(getCached('series:1')).toEqual(['kept']);
    });
});
