import { useCallback, useEffect, useRef, useState } from 'react';
import { STORAGE_KEYS, AUTO_SAVE_DELAY_MS } from '../lib/constants';
import { notify } from '../lib/notify';
import { captureException } from '../lib/errorReporting';
import { formatTimeAgo } from '../lib/format';

const SERVER_SAVE_DELAY_MS = 5000;

export interface DraftData {
    title: string;
    content: string;
    is_public: boolean;
    tags: string;
    savedAt: string;
}

export interface PostFormData {
    title: string;
    content: string;
    is_public: boolean;
    tags: string;
}

export type SaveStatus = 'saved' | 'saving' | 'error';

export interface ServerSaveOptions {
    enabled: boolean;
    delay?: number;
    onSave: (data: PostFormData) => Promise<void>;
}

export interface UseAutoSaveReturn {
    saveStatus: SaveStatus;
    loadDraft: () => DraftData | null;
    clearDraft: () => void;
    getFormattedSaveTime: () => string;
}

interface LastSave {
    form: PostFormData;
    failed: boolean;
}

function sameForm(a: PostFormData, b: PostFormData): boolean {
    return a.title === b.title && a.content === b.content && a.is_public === b.is_public && (a.tags || '') === (b.tags || '');
}

export function readStoredDraft(storageKey: string): DraftData | null {
    try {
        const saved = localStorage.getItem(storageKey);
        return saved ? JSON.parse(saved) as DraftData : null;
    } catch (error) {
        captureException(error, { source: 'useAutoSave.load' });
        return null;
    }
}

function statusOf(form: PostFormData, baseline: PostFormData | undefined, lastSave: LastSave | null): SaveStatus {
    if (lastSave && sameForm(form, lastSave.form)) return lastSave.failed ? 'error' : 'saved';
    if (baseline && sameForm(form, baseline)) return 'saved';
    return 'saving';
}

export function useAutoSave(
    formData: PostFormData,
    storageKey: string = STORAGE_KEYS.DRAFT,
    serverSave?: ServerSaveOptions,
    baseline?: PostFormData
): UseAutoSaveReturn {
    const [lastSave, setLastSave] = useState<LastSave | null>(null);
    const saveStatus = statusOf(formData, baseline, lastSave);
    const hasNotifiedFailureRef = useRef(false);

    const saveDraft = useCallback((data: PostFormData) => {
        try {
            const draftData: DraftData = {
                title: data.title,
                content: data.content,
                is_public: data.is_public,
                tags: data.tags || '',
                savedAt: new Date().toISOString(),
            };
            localStorage.setItem(storageKey, JSON.stringify(draftData));
            setLastSave({ form: data, failed: false });
        } catch (error) {
            captureException(error, { source: 'useAutoSave.save' });
            setLastSave({ form: data, failed: true });
        }
    }, [storageKey]);

    useEffect(() => {
        if (baseline && sameForm(formData, baseline)) return;
        const timeoutId = setTimeout(() => saveDraft(formData), AUTO_SAVE_DELAY_MS);
        return () => clearTimeout(timeoutId);
    }, [formData, saveDraft, baseline]);

    const serverSaveEnabled = serverSave?.enabled ?? false;
    const serverSaveDelay = serverSave?.delay ?? SERVER_SAVE_DELAY_MS;
    const onServerSave = serverSave?.onSave;

    useEffect(() => {
        if (!serverSaveEnabled || !onServerSave) return;

        const timeoutId = setTimeout(async () => {
            try {
                await onServerSave(formData);
                hasNotifiedFailureRef.current = false;
            } catch {
                if (!hasNotifiedFailureRef.current) {
                    notify.error('자동 저장 실패. 네트워크를 확인해주세요.');
                    hasNotifiedFailureRef.current = true;
                }
            }
        }, serverSaveDelay);

        return () => clearTimeout(timeoutId);
    }, [formData, serverSaveEnabled, serverSaveDelay, onServerSave]);

    const loadDraft = useCallback((): DraftData | null => readStoredDraft(storageKey), [storageKey]);

    const clearDraft = useCallback(() => {
        try {
            localStorage.removeItem(storageKey);
            setLastSave({ form: formData, failed: false });
        } catch (error) {
            captureException(error, { source: 'useAutoSave.clear' });
        }
    }, [storageKey, formData]);

    const getFormattedSaveTime = (): string => {
        const draft = loadDraft();
        return draft?.savedAt ? formatTimeAgo(draft.savedAt) : '';
    };

    return {
        saveStatus,
        loadDraft,
        clearDraft,
        getFormattedSaveTime,
    };
}
