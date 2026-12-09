import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { ThemeContext, type Theme } from './ThemeContext';
import { STORAGE_KEYS } from '../lib/constants';
import { useHydrated } from '../hooks/useHydrated';

const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)';
const themeListeners = new Set<() => void>();

function readChosenTheme(): Theme | null {
    try {
        const saved = localStorage.getItem(STORAGE_KEYS.THEME);
        return saved === 'dark' || saved === 'light' ? saved : null;
    } catch {
        return null;
    }
}

function readTheme(): Theme {
    return readChosenTheme() ?? (window.matchMedia?.(DARK_SCHEME_QUERY).matches ? 'dark' : 'light');
}

function subscribeTheme(onChange: () => void): () => void {
    const systemScheme = window.matchMedia?.(DARK_SCHEME_QUERY);
    themeListeners.add(onChange);
    window.addEventListener('storage', onChange);
    systemScheme?.addEventListener('change', onChange);
    return () => {
        themeListeners.delete(onChange);
        window.removeEventListener('storage', onChange);
        systemScheme?.removeEventListener('change', onChange);
    };
}

function chooseTheme(theme: Theme): void {
    try {
        localStorage.setItem(STORAGE_KEYS.THEME, theme);
    } finally {
        themeListeners.forEach(onChange => onChange());
    }
}

interface ThemeProviderProps {
    children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
    const theme = useSyncExternalStore<Theme>(subscribeTheme, readTheme, () => 'light');
    const hydrated = useHydrated();

    useEffect(() => {
        if (hydrated) document.documentElement.setAttribute('data-theme', theme);
    }, [hydrated, theme]);

    const toggleTheme = () => chooseTheme(theme === 'light' ? 'dark' : 'light');

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}
