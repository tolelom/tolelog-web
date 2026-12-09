import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import DraftsPage from '../DraftsPage';
import { renderWithProviders } from '../../test-utils/renderWithProviders';
import { makePostListItem } from '../../test-utils/fixtures';
import { POST_API } from '../../lib/api';

vi.mock('../../lib/api', () => ({
    POST_API: { getDrafts: vi.fn(), deletePost: vi.fn() },
}));

vi.mock('vite-react-ssg', () => ({
    Head: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mockGetDrafts = vi.mocked(POST_API.getDrafts);
const mockDeletePost = vi.mocked(POST_API.deletePost);

describe('DraftsPage', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.spyOn(window, 'confirm').mockReturnValue(true);
    });

    it('lists the drafts and drops one from the list once it is deleted', async () => {
        mockGetDrafts.mockResolvedValue({ status: 'success', data: [makePostListItem({ id: 1, title: '첫 초안' }), makePostListItem({ id: 2, title: '둘째 초안' })] });
        mockDeletePost.mockResolvedValue({ status: 'success', data: null } as never);
        renderWithProviders(<DraftsPage />, { authValue: { token: 'T', userId: 1 } });

        expect(await screen.findByText('첫 초안')).toBeInTheDocument();
        fireEvent.click(screen.getAllByRole('button', { name: '초안 삭제' })[0]);

        await waitFor(() => expect(screen.queryByText('첫 초안')).not.toBeInTheDocument());
        expect(screen.getByText('둘째 초안')).toBeInTheDocument();
        expect(mockDeletePost).toHaveBeenCalledWith(1, 'T');
    });

    it('shows the failure and loads again on retry', async () => {
        mockGetDrafts
            .mockRejectedValueOnce(new Error('서버 오류'))
            .mockResolvedValueOnce({ status: 'success', data: [makePostListItem({ id: 3, title: '다시 받은 초안' })] });
        renderWithProviders(<DraftsPage />, { authValue: { token: 'T', userId: 1 } });

        expect(await screen.findByText('서버 오류')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: '다시 시도' }));
        expect(await screen.findByText('다시 받은 초안')).toBeInTheDocument();
    });
});
