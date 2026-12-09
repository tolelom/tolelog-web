import { describe, it, expect } from 'vitest';
import { isValidElement } from 'react';
import { routes } from '../App';
import PrivateRoute from '../components/PrivateRoute';
import { PRIVATE_ROUTE_PATHS } from '../privateRoutes';

describe('routes', () => {
    it('lists every PrivateRoute path in PRIVATE_ROUTE_PATHS so prerendering skips it', () => {
        const guardedPaths = (routes[0].children ?? [])
            .filter(route => isValidElement(route.element) && route.element.type === PrivateRoute)
            .map(route => route.path);

        expect(guardedPaths).toEqual([...PRIVATE_ROUTE_PATHS]);
    });
});
