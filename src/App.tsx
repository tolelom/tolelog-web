import { lazy, type ComponentType } from 'react';
import type { RouteRecord } from 'vite-react-ssg';
import Layout from './Layout';
import PrivateRoute from './components/PrivateRoute';
import { PRIVATE_ROUTE_PATHS, type PrivateRoutePath } from './privateRoutes';
import './App.css';

const EditorPage = lazy(() => import('./pages/EditorPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const DraftsPage = lazy(() => import('./pages/DraftsPage'));

const privatePages: Record<PrivateRoutePath, ComponentType> = {
    settings: SettingsPage,
    drafts: DraftsPage,
    editor: EditorPage,
    'editor/:postId': EditorPage,
    editor_private: EditorPage,
};

const privateRoutes: RouteRecord[] = PRIVATE_ROUTE_PATHS.map(path => {
    const Page = privatePages[path];
    return { path, element: <PrivateRoute><Page /></PrivateRoute> };
});

// 공개 라우트는 route.lazy 로 불러온다. Component 에 React.lazy 를 넘기면 vite-react-ssg 가 에셋을 모을 때
// 이미 로드된 lazy 의 모듈 객체에 toString 을 불러 prerender 가 페이지 순서에 따라 실패한다.
// 로그인이 필요한 라우트는 vite.config 의 includedRoutes 에서 prerender 하지 않는다.
export const routes: RouteRecord[] = [
    {
        path: '/',
        element: <Layout />,
        entry: 'src/Layout.tsx',
        children: [
            { index: true, lazy: async () => ({ Component: (await import('./pages/HomePage')).default }), entry: 'src/pages/HomePage.tsx' },
            { path: 'post/:postId', lazy: async () => {
                const [page, data] = await Promise.all([import('./pages/PostDetailPage'), import('./pages/postDetailLoader')]);
                return { Component: page.default, loader: data.loader };
            }, entry: 'src/pages/PostDetailPage.tsx' },
            { path: 'user/:userId', lazy: async () => ({ Component: (await import('./pages/UserProfilePage')).default }), entry: 'src/pages/UserProfilePage.tsx' },
            { path: 'series/:seriesId', lazy: async () => ({ Component: (await import('./pages/SeriesDetailPage')).default }), entry: 'src/pages/SeriesDetailPage.tsx' },
            { path: 'login', lazy: async () => ({ Component: (await import('./pages/LoginPage')).default }), entry: 'src/pages/LoginPage.tsx' },
            { path: 'register', lazy: async () => ({ Component: (await import('./pages/RegisterPage')).default }), entry: 'src/pages/RegisterPage.tsx' },
            ...privateRoutes,
            { path: '*', lazy: async () => ({ Component: (await import('./pages/NotFoundPage')).default }), entry: 'src/pages/NotFoundPage.tsx' },
        ],
    },
];
