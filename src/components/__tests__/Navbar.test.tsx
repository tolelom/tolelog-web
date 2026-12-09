import { describe, it, expect } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Navbar';
import { renderWithProviders } from '../../test-utils/renderWithProviders';

describe('Navbar', () => {
    const loggedOut = { token: null };

    it('shows both login and register links on other pages', () => {
        renderWithProviders(<Navbar />, { route: '/', authValue: loggedOut });
        expect(screen.getByRole('link', { name: '로그인' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: '회원가입' })).toBeInTheDocument();
    });

    it('closes the user menu when the visitor moves to another page', () => {
        function GoHome() {
            const navigate = useNavigate();
            return <button onClick={() => navigate('/drafts')}>이동</button>;
        }
        renderWithProviders(<><Navbar /><GoHome /></>, { route: '/', authValue: { token: 'T', userId: 1, username: 'tolelom' } });
        fireEvent.click(screen.getByRole('button', { name: '사용자 메뉴' }));
        expect(screen.getByRole('menu')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: '이동' }));
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    it('hides the link to the page the visitor is already on', () => {
        renderWithProviders(<Navbar />, { route: '/login', authValue: loggedOut });
        expect(screen.queryByRole('link', { name: '로그인' })).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: '회원가입' })).toBeInTheDocument();
    });
});
