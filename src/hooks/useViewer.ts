import { useContext, useMemo } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useLatestRef } from './useLatestRef';

export interface Viewer {
    id: number | null;
    token: () => string | undefined;
}

export function useViewer(): Viewer {
    const { userId, token } = useContext(AuthContext);
    const tokenRef = useLatestRef(token);
    return useMemo(() => ({ id: userId, token: () => tokenRef.current ?? undefined }), [userId, tokenRef]);
}
