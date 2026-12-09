import { useCallback, useMemo, useRef } from 'react';
import { POST_API } from '../lib/api';
import type { PostFormData, ServerSaveOptions } from './useAutoSave';

const UNTITLED = '제목 없음';

export function useServerDraft(token: string | null, enabled: boolean) {
    const draftIdRef = useRef<number | null>(null);
    const inFlightRef = useRef<Promise<void> | null>(null);
    const isPublishingRef = useRef(false);

    const saveDraft = useCallback(async (data: PostFormData) => {
        if (!token || !data.content.trim() || isPublishingRef.current) return;
        const title = data.title.trim() || UNTITLED;
        const save = (async () => {
            if (draftIdRef.current) {
                await POST_API.saveDraft(draftIdRef.current, title, data.content, data.tags || '', token);
            } else {
                const result = await POST_API.createDraft(title, data.content, data.tags || '', token);
                draftIdRef.current = result.data.id;
            }
        })();
        inFlightRef.current = save;
        try {
            await save;
        } finally {
            if (inFlightRef.current === save) inFlightRef.current = null;
        }
    }, [token]);

    const serverSaveOptions = useMemo<ServerSaveOptions>(() => ({
        enabled: enabled && !!token,
        onSave: saveDraft,
    }), [enabled, token, saveDraft]);

    const beginPublish = useCallback(async (): Promise<number | null> => {
        isPublishingRef.current = true;
        await inFlightRef.current?.catch(() => {});
        return draftIdRef.current;
    }, []);

    const cancelPublish = useCallback(() => {
        isPublishingRef.current = false;
    }, []);

    return { serverSaveOptions, beginPublish, cancelPublish };
}
