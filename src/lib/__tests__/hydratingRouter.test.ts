import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RouteObject } from 'react-router-dom';
import { createHydratingRouter } from '../hydratingRouter';

function prerenderedRoutes(staticLoader: () => Promise<unknown>): RouteObject[] {
    return [{
        id: '0',
        path: '/',
        loader: staticLoader,
        children: [
            { id: '0-0', index: true, loader: staticLoader },
            { id: '0-1', path: 'post/:postId', loader: staticLoader },
        ],
    }];
}

function openPrerenderedPage(path: string, loaderData: Record<string, unknown>) {
    window.history.replaceState(null, '', path);
    window.__staticRouterHydrationData = { loaderData, actionData: null, errors: null };
}

describe('createHydratingRouter', () => {
    afterEach(() => {
        delete window.__staticRouterHydrationData;
    });

    it('is ready to hydrate the home page without waiting for static loader data', () => {
        const staticLoader = vi.fn(async () => null);
        openPrerenderedPage('/', {});

        const router = createHydratingRouter(prerenderedRoutes(staticLoader), {});

        expect(router.state.initialized).toBe(true);
        expect(staticLoader).not.toHaveBeenCalled();
        router.dispose();
    });

    it('is ready to hydrate a post page with the data rendered into it', () => {
        const staticLoader = vi.fn(async () => null);
        openPrerenderedPage('/post/1', { '0-1': { title: 'prerendered' } });

        const router = createHydratingRouter(prerenderedRoutes(staticLoader), {});

        expect(router.state.initialized).toBe(true);
        expect(router.state.loaderData['0-1']).toEqual({ title: 'prerendered' });
        router.dispose();
    });

    it('still loads post data through the static loader when navigating to a post', async () => {
        const staticLoader = vi.fn(async () => ({ title: 'static' }));
        openPrerenderedPage('/', {});
        const router = createHydratingRouter(prerenderedRoutes(staticLoader), {});

        await router.navigate('/post/2');

        expect(router.state.loaderData['0-1']).toEqual({ title: 'static' });
        router.dispose();
    });
});
