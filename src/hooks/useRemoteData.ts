import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { errorMessage } from '../lib/errorMessage';
import { isAbortError } from '../lib/isAbortError';

export type RemoteLoad<T> = (signal: AbortSignal) => Promise<{ data: T }> | null;

export interface RemoteData<T> {
    data: T | null;
    loading: boolean;
    error: string | null;
    reload: () => Promise<void>;
    setData: Dispatch<SetStateAction<T | null>>;
}

export function useRemoteData<T>(load: RemoteLoad<T>, failureMessage: string): RemoteData<T> {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const running = useRef<AbortController | null>(null);

    const fetchInto = useCallback(async (controller: AbortController): Promise<void> => {
        const pending = load(controller.signal);
        if (!pending) return;
        setLoading(true);
        setError(null);
        try {
            const response = await pending;
            if (!controller.signal.aborted) setData(response.data);
        } catch (err: unknown) {
            if (!controller.signal.aborted && !isAbortError(err)) setError(errorMessage(err, failureMessage));
        } finally {
            if (!controller.signal.aborted) setLoading(false);
        }
    }, [load, failureMessage]);

    const start = useCallback(() => {
        running.current?.abort();
        const controller = new AbortController();
        running.current = controller;
        return { controller, done: fetchInto(controller) };
    }, [fetchInto]);

    useEffect(() => {
        const { controller } = start();
        return () => controller.abort();
    }, [start]);

    const reload = useCallback(() => start().done, [start]);

    return { data, loading, error, reload, setData };
}
