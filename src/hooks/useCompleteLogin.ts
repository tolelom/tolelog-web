import { useContext } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import type { AuthData } from '../types';

export function useCompleteLogin(): (auth: AuthData) => void {
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useContext(AuthContext);

    return (auth: AuthData) => {
        login({
            token: auth.access_token,
            refreshToken: auth.refresh_token,
            username: auth.username,
            userId: auth.user_id,
            avatarUrl: auth.avatar_url,
        });
        const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname || '/';
        navigate(from, { replace: true });
    };
}
