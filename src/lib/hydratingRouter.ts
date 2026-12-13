import { createBrowserRouter, matchRoutes, type HydrationState, type RouteObject } from 'react-router-dom';

type BrowserRouterOptions = Parameters<typeof createBrowserRouter>[1];

declare global {
    interface Window {
        __staticRouterHydrationData?: HydrationState;
    }
}

function withEmptyDataForMatchedRoutes(
    routes: RouteObject[],
    hydrationData: HydrationState | undefined,
    basename: string | undefined,
): HydrationState | undefined {
    if (!hydrationData) return hydrationData;
    const matches = matchRoutes(routes, window.location, basename) ?? [];
    const loaderData: Record<string, unknown> = {};
    for (const { route } of matches) {
        if (route.id) loaderData[route.id] = null;
    }
    return { ...hydrationData, loaderData: { ...loaderData, ...hydrationData.loaderData } };
}

export function createHydratingRouter(routes: RouteObject[], options?: BrowserRouterOptions) {
    const hydrationData = withEmptyDataForMatchedRoutes(
        routes,
        options?.hydrationData ?? window.__staticRouterHydrationData,
        options?.basename,
    );
    return createBrowserRouter(routes, { ...options, hydrationData });
}
