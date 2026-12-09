import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

function listPage(ids: number[], totalPages: number): Response {
    const body = { status: 'success', data: { posts: ids.map(id => ({ id, title: `post ${id}` })), pagination: { total_pages: totalPages } } };
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

async function loadFindPublicPostMeta() {
    vi.resetModules();
    return (await import('../meta')).findPublicPostMeta;
}

describe('findPublicPostMeta', () => {
    beforeEach(() => {
        vi.stubGlobal('fetch', vi.fn());
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('finds a post on a later page of the public list', async () => {
        vi.mocked(fetch)
            .mockResolvedValueOnce(listPage([1, 2], 2))
            .mockResolvedValueOnce(listPage([3], 2));
        const findPublicPostMeta = await loadFindPublicPostMeta();

        expect(await findPublicPostMeta(3)).toMatchObject({ id: 3 });
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('reads the public list instead of the post detail, so building pages does not count as a view', async () => {
        vi.mocked(fetch).mockResolvedValueOnce(listPage([7], 1));
        const findPublicPostMeta = await loadFindPublicPostMeta();

        await findPublicPostMeta(7);

        const url = String(vi.mocked(fetch).mock.calls[0][0]);
        expect(url).toMatch(/\/api\/v1\/posts\?/);
        expect(url).not.toMatch(/\/api\/v1\/posts\/7/);
    });

    it('keeps posts from earlier pages when a later page fails', async () => {
        vi.mocked(fetch)
            .mockResolvedValueOnce(listPage([1, 2], 3))
            .mockResolvedValueOnce(new Response('{}', { status: 500 }));
        const findPublicPostMeta = await loadFindPublicPostMeta();

        expect(await findPublicPostMeta(2)).toMatchObject({ id: 2 });
        expect(await findPublicPostMeta(9)).toBeNull();
        expect(fetch).toHaveBeenCalledTimes(2);
    });
});
