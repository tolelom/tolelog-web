import { STORAGE_KEYS } from './constants';

export interface Session {
    token: string | null;
    refreshToken: string | null;
    username: string | null;
    userId: number | null;
    avatarUrl: string | null;
}

export interface SessionTokens {
    token: string;
    refreshToken: string;
}

export const NO_SESSION: Session = { token: null, refreshToken: null, username: null, userId: null, avatarUrl: null };

const listeners = new Set<() => void>();
let snapshot: { stored: string; session: Session } | null = null;

export function readSession(): Session {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    const user = localStorage.getItem(STORAGE_KEYS.USER);
    const stored = JSON.stringify([token, refreshToken, user]);
    if (snapshot?.stored !== stored) {
        snapshot = { stored, session: { token, refreshToken, ...userFrom(user) } };
    }
    return snapshot.session;
}

export function subscribeSession(onChange: () => void): () => void {
    listeners.add(onChange);
    window.addEventListener('storage', onChange);
    return () => {
        listeners.delete(onChange);
        window.removeEventListener('storage', onChange);
    };
}

export function startSession(session: SessionTokens & Pick<Session, 'username' | 'userId' | 'avatarUrl'>): void {
    localStorage.setItem(STORAGE_KEYS.TOKEN, session.token);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, session.refreshToken);
    writeUser(session);
    notify();
}

export function storeRefreshedTokens(usedRefreshToken: string, tokens: SessionTokens): boolean {
    if (localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) !== usedRefreshToken) return false;
    localStorage.setItem(STORAGE_KEYS.TOKEN, tokens.token);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken);
    notify();
    return true;
}

export function expireSession(usedRefreshToken: string): void {
    if (localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) === usedRefreshToken) endSession();
}

export function updateAvatarUrl(avatarUrl: string | null): void {
    const session = readSession();
    if (!session.userId) return;
    writeUser({ ...session, avatarUrl });
    notify();
}

export function endSession(): void {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    notify();
}

function userFrom(stored: string | null): Pick<Session, 'username' | 'userId' | 'avatarUrl'> {
    try {
        const user = stored ? JSON.parse(stored) : null;
        return { username: user?.username ?? null, userId: user?.user_id ?? null, avatarUrl: user?.avatar_url || null };
    } catch {
        return { username: null, userId: null, avatarUrl: null };
    }
}

function writeUser(user: Pick<Session, 'username' | 'userId' | 'avatarUrl'>): void {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify({ username: user.username, user_id: user.userId, avatar_url: user.avatarUrl || '' }));
}

function notify(): void {
    listeners.forEach(onChange => onChange());
}
