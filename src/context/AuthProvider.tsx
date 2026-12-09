import { useSyncExternalStore, type ReactNode } from 'react';
import { AuthContext, type LoginParams } from './AuthContext';
import { AUTH_API } from '../lib/api';
import { NO_SESSION, endSession, readSession, startSession, subscribeSession, updateAvatarUrl } from '../lib/session';
import { useHydrated } from '../hooks/useHydrated';

interface AuthProviderProps {
    children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
    const session = useSyncExternalStore(subscribeSession, readSession, () => NO_SESSION);
    const ready = useHydrated();

    const login = (params: LoginParams) => {
        startSession({ ...params, avatarUrl: params.avatarUrl || null });
    };

    const logout = () => {
        const { token } = session;
        endSession();
        if (token) AUTH_API.logout(token);
    };

    return (
        <AuthContext.Provider value={{ ...session, ready, login, logout, setAvatarUrl: updateAvatarUrl }}>
            {children}
        </AuthContext.Provider>
    );
}
