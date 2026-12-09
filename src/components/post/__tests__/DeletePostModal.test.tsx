import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import DeletePostModal from '../DeletePostModal';

describe('DeletePostModal', () => {
    it('puts the first focus on cancel so pressing Enter does not delete the post by accident', async () => {
        render(<DeletePostModal isDeleting={false} onConfirm={vi.fn()} onCancel={vi.fn()} />);
        await waitFor(() => expect(screen.getByRole('button', { name: '취소' })).toHaveFocus());
    });
});
