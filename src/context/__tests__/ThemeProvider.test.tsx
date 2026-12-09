import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { useContext } from 'react';
import { ThemeContext } from '../ThemeContext';
import { ThemeProvider } from '../ThemeProvider';
import { STORAGE_KEYS } from '../../lib/constants';

function ThemeProbe() {
    const { theme, toggleTheme } = useContext(ThemeContext);
    return <button onClick={toggleTheme}>{theme}</button>;
}

function prefersDark(dark: boolean) {
    vi.stubGlobal('matchMedia', (query: string) => ({
        matches: dark && query === '(prefers-color-scheme: dark)',
        addEventListener: () => {},
        removeEventListener: () => {},
    }));
}

describe('ThemeProvider', () => {
    beforeEach(() => {
        localStorage.clear();
        document.documentElement.removeAttribute('data-theme');
    });
    afterEach(() => vi.unstubAllGlobals());

    it('uses the theme the visitor chose before', () => {
        prefersDark(true);
        localStorage.setItem(STORAGE_KEYS.THEME, 'light');
        render(<ThemeProvider><ThemeProbe /></ThemeProvider>);
        expect(screen.getByRole('button')).toHaveTextContent('light');
        expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    });

    it('follows the system setting until the visitor chooses', () => {
        prefersDark(true);
        render(<ThemeProvider><ThemeProbe /></ThemeProvider>);
        expect(screen.getByRole('button')).toHaveTextContent('dark');
        expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
        expect(localStorage.getItem(STORAGE_KEYS.THEME)).toBeNull();
    });

    it('remembers the theme the visitor switches to', () => {
        prefersDark(false);
        render(<ThemeProvider><ThemeProbe /></ThemeProvider>);
        fireEvent.click(screen.getByRole('button'));
        expect(screen.getByRole('button')).toHaveTextContent('dark');
        expect(localStorage.getItem(STORAGE_KEYS.THEME)).toBe('dark');
        expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    });
});
