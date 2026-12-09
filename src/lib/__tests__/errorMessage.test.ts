import { describe, it, expect } from 'vitest';
import { errorMessage } from '../errorMessage';

describe('errorMessage', () => {
    it('shows the message of a thrown Error', () => {
        expect(errorMessage(new Error('서버 오류'), '실패했습니다')).toBe('서버 오류');
    });

    it('falls back when something other than an Error is thrown', () => {
        expect(errorMessage('boom', '실패했습니다')).toBe('실패했습니다');
    });
});
