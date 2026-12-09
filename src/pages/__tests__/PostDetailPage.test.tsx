import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor, within } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router-dom';
import PostDetailPage from '../PostDetailPage';
import { postPath } from '../../features/posts/slug';
import { renderWithProviders } from '../../test-utils/renderWithProviders';
import { makePost } from '../../test-utils/fixtures';
import { POST_API, LIKE_API, COMMENT_API, SERIES_API } from '../../lib/api';

// jsdom does not implement IntersectionObserver — provide a no-op stub
class MockIntersectionObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
}
vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
    return {
        ...actual,
        useParams: () => ({ postId: '1' }),
        useLoaderData: () => null,
    };
});

vi.mock('../../lib/api', () => ({
    POST_API: { getPost: vi.fn(), deletePost: vi.fn() },
    LIKE_API: { getStatus: vi.fn(), toggle: vi.fn() },
    COMMENT_API: { getComments: vi.fn() },
    SERIES_API: { getSeriesNav: vi.fn(), getSeries: vi.fn() },
}));

// vite-react-ssg 의 Head 는 HelmetProvider 컨텍스트가 필요하므로 테스트에서는 children 만 렌더
vi.mock('vite-react-ssg', () => ({
    Head: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mockGetPost = vi.mocked(POST_API.getPost);
const mockGetStatus = vi.mocked(LIKE_API.getStatus);
const mockToggle = vi.mocked(LIKE_API.toggle);
const mockGetComments = vi.mocked(COMMENT_API.getComments);
const mockGetSeriesNav = vi.mocked(SERIES_API.getSeriesNav);

describe('PostDetailPage', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockGetComments.mockResolvedValue({ status: 'success', data: { comments: [], total: 0 } });
        mockGetStatus.mockResolvedValue({ status: 'success', data: { liked: false } });
        mockGetSeriesNav.mockResolvedValue({ status: 'success', data: null });
    });

    it('글을 렌더한다 (제목, 작성자, 본문)', async () => {
        mockGetPost.mockResolvedValueOnce({
            status: 'success',
            data: makePost({ title: '내 글', author: 'alice', content: '본문 문단' }),
        });
        renderWithProviders(<PostDetailPage />);
        // title appears in both breadcrumb and h1 — use heading role
        expect(await screen.findByRole('heading', { name: '내 글' })).toBeInTheDocument();
        expect(screen.getByText(/alice/)).toBeInTheDocument();
        expect(screen.getByText('본문 문단')).toBeInTheDocument();
    });

    it('글을 찾지 못하면 에러 메시지를 표시한다', async () => {
        mockGetPost.mockRejectedValueOnce(Object.assign(new Error('게시글을 찾을 수 없습니다'), { status: 404 }));
        renderWithProviders(<PostDetailPage />);
        expect(await screen.findByText(/글을 찾을 수 없습니다/)).toBeInTheDocument();
    });

    it('비로그인 시 좋아요 버튼이 비활성화된다', async () => {
        mockGetPost.mockResolvedValueOnce({ status: 'success', data: makePost() });
        renderWithProviders(<PostDetailPage />);
        const btn = await screen.findByTitle(/로그인 후 이용 가능/);
        expect(btn).toBeDisabled();
    });

    it('이미 좋아요한 글이면 좋아요 취소 버튼과 글의 좋아요 수를 보여 준다', async () => {
        mockGetPost.mockResolvedValueOnce({ status: 'success', data: makePost({ like_count: 3 }) });
        mockGetStatus.mockResolvedValueOnce({ status: 'success', data: { liked: true } });
        renderWithProviders(<PostDetailPage />, { authValue: { token: 'T', userId: 99 } });
        const button = await screen.findByTitle('좋아요 취소');
        expect(button).toHaveTextContent('3');
    });

    it('좋아요 클릭 시 LIKE_API.toggle이 호출되고 count/liked가 업데이트된다', async () => {
        mockGetPost.mockResolvedValueOnce({
            status: 'success',
            data: makePost({ like_count: 5 }),
        });
        mockToggle.mockResolvedValueOnce({
            status: 'success',
            data: { liked: true, like_count: 6 },
        });
        renderWithProviders(<PostDetailPage />, {
            authValue: { token: 'T', userId: 99 },
        });
        const btn = await screen.findByTitle('좋아요');
        fireEvent.click(btn);
        await waitFor(() => expect(mockToggle).toHaveBeenCalledWith('1', 'T'));
        await screen.findByText('6');
    });

    it('댓글 섹션이 렌더된다 (빈 목록이라도)', async () => {
        mockGetPost.mockResolvedValueOnce({ status: 'success', data: makePost() });
        renderWithProviders(<PostDetailPage />);
        // wait for post to load by finding the h1 heading
        await screen.findByRole('heading', { name: makePost().title });
        expect(await screen.findByText('아직 댓글이 없습니다.')).toBeInTheDocument();
    });

    it('본인 글에만 삭제 버튼이 보인다', async () => {
        mockGetPost.mockResolvedValueOnce({
            status: 'success',
            data: makePost({ user_id: 42 }),
        });
        renderWithProviders(<PostDetailPage />, {
            authValue: { token: 'T', userId: 42 },
        });
        expect(await screen.findByRole('button', { name: /삭제/ })).toBeInTheDocument();
    });

    it('숫자 주소나 옛 슬러그로 들어오면 주소창을 지금 제목의 주소로 바꾼다', async () => {
        mockGetPost.mockResolvedValueOnce({ status: 'success', data: makePost({ id: 1, title: '새 제목' }) });
        function PathProbe() {
            return <p data-testid="path">{useLocation().pathname}</p>;
        }
        renderWithProviders(
            <>
                <Routes><Route path="/post/:postId" element={<PostDetailPage />} /></Routes>
                <PathProbe />
            </>,
            { route: '/post/1' },
        );
        await screen.findByRole('heading', { name: '새 제목' });
        await waitFor(() => expect(screen.getByTestId('path')).toHaveTextContent(postPath({ id: 1, title: '새 제목' })));
    });

    it('태그를 누르면 그 태그로 거른 홈 목록으로 간다', async () => {
        mockGetPost.mockResolvedValueOnce({
            status: 'success',
            data: makePost({ title: '태그 글', tags: 'gc, 기초' }),
        });
        function HomeProbe() {
            return <p>홈 {useLocation().search}</p>;
        }
        renderWithProviders(
            <Routes>
                <Route path="/post/:postId" element={<PostDetailPage />} />
                <Route path="/" element={<HomeProbe />} />
            </Routes>,
            { route: postPath({ id: 1, title: '태그 글' }) },
        );
        fireEvent.click(await screen.findByRole('button', { name: '기초' }));
        expect(await screen.findByText(`홈 ?tag=${encodeURIComponent('기초')}`)).toBeInTheDocument();
    });

    it('토큰만 갱신되면 글을 다시 부르지 않고, 다른 사용자로 바뀌면 다시 부른다', async () => {
        mockGetPost.mockResolvedValue({ status: 'success', data: makePost({ title: '긴 글' }) });
        const { rerenderAuth } = renderWithProviders(<PostDetailPage />, { authValue: { token: 'old', userId: 7 } });
        await screen.findByRole('heading', { name: '긴 글' });

        rerenderAuth({ token: 'refreshed', userId: 7 });
        expect(screen.getByRole('heading', { name: '긴 글' })).toBeInTheDocument();
        expect(mockGetPost).toHaveBeenCalledTimes(1);

        rerenderAuth({ token: null, userId: null });
        await waitFor(() => expect(mockGetPost).toHaveBeenCalledTimes(2));
    });

    it('삭제 확인 창은 Escape 로 닫히고, 확인하면 글을 지운 뒤 홈으로 간다', async () => {
        mockGetPost.mockResolvedValueOnce({ status: 'success', data: makePost({ user_id: 42 }) });
        vi.mocked(POST_API.deletePost).mockResolvedValueOnce({ status: 'success', data: null });
        renderWithProviders(
            <Routes>
                <Route path="/post/:postId" element={<PostDetailPage />} />
                <Route path="/" element={<p>홈 화면</p>} />
            </Routes>,
            { route: '/post/1', authValue: { token: 'T', userId: 42 } },
        );

        fireEvent.click(await screen.findByRole('button', { name: '삭제' }));
        expect(screen.getByRole('dialog', { name: '글 삭제 확인' })).toBeInTheDocument();
        fireEvent.keyDown(window, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: '삭제' }));
        const dialog = screen.getByRole('dialog', { name: '글 삭제 확인' });
        fireEvent.click(within(dialog).getByRole('button', { name: '삭제' }));
        await waitFor(() => expect(POST_API.deletePost).toHaveBeenCalledWith('1', 'T'));
        expect(await screen.findByText('홈 화면')).toBeInTheDocument();
    });
});

