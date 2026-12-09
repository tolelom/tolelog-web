import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { useState } from 'react';
import SeriesFormModal from '../SeriesFormModal';

function ModalHost() {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button onClick={() => setOpen(true)}>시리즈 만들기</button>
            {open && <SeriesFormModal onSubmit={async () => {}} onClose={() => setOpen(false)} />}
        </>
    );
}

describe('SeriesFormModal', () => {
    it('returns the focus to the button that opened it once it closes', () => {
        render(<ModalHost />);
        const opener = screen.getByRole('button', { name: '시리즈 만들기' });
        opener.focus();
        fireEvent.click(opener);
        expect(screen.getByRole('textbox', { name: /제목/ })).toHaveFocus();

        fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
        expect(opener).toHaveFocus();
    });
});
