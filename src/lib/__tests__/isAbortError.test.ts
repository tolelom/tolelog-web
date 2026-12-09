import { describe, it, expect } from 'vitest';
import { isAbortError } from '../isAbortError';

describe('isAbortError', () => {
    it('recognizes the error a cancelled fetch throws', () => {
        expect(isAbortError(new DOMException('aborted', 'AbortError'))).toBe(true);
    });

    it('treats other failures as real errors', () => {
        expect(isAbortError(new Error('down'))).toBe(false);
        expect(isAbortError('down')).toBe(false);
    });
});
