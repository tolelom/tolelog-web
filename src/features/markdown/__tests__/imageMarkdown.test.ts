import { describe, it, expect } from 'vitest';
import { formatImageLine, parseImageLine, withImageWidth } from '../imageMarkdown';

describe('formatImageLine', () => {
    it('writes an image line that parseImageLine reads back', () => {
        const line = formatImageLine('cat.png', '/uploads/cat.png');
        expect(line).toBe('![cat.png](/uploads/cat.png)');
        expect(parseImageLine(line)).toEqual({ alt: 'cat.png', src: '/uploads/cat.png', width: null });
    });
});

describe('withImageWidth', () => {
    it('sets the width of an image line', () => {
        expect(withImageWidth('![x](/a.png)', '40%')).toBe('![x](/a.png){width=40%}');
    });

    it('drops the width to restore the original size', () => {
        expect(withImageWidth('![x](/a.png){width=40%}', null)).toBe('![x](/a.png)');
    });

    it('leaves lines that are not images alone', () => {
        expect(withImageWidth('plain text', '40%')).toBeNull();
    });
});
