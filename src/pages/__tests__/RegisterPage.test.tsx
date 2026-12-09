import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { ReactElement } from 'react';
import RegisterPage from '../RegisterPage';
import { AuthContext } from '../../context/AuthContext';
import { renderWithProviders } from '../../test-utils/renderWithProviders';
import { makeAuthValue } from '../../test-utils/fixtures';

vi.mock('vite-react-ssg', () => ({
    Head: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

function pageAs(token: string | null): ReactElement {
    return (
        <MemoryRouter initialEntries={['/register']}>
            <AuthContext.Provider value={makeAuthValue({ token })}>
                <Routes>
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/" element={<p>홈 화면</p>} />
                </Routes>
            </AuthContext.Provider>
        </MemoryRouter>
    );
}

describe('RegisterPage', () => {
    it('sends a signed-in visitor to the home page', async () => {
        renderWithProviders(
            <Routes>
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/" element={<p>홈 화면</p>} />
            </Routes>,
            { route: '/register', authValue: { token: 'T', userId: 1 } },
        );
        expect(await screen.findByText('홈 화면')).toBeInTheDocument();
    });

    it('renders the same first frame whether or not the visitor is signed in, so late hydration never mismatches', () => {
        expect(renderToString(pageAs('T'))).toBe(renderToString(pageAs(null)));
    });
});
