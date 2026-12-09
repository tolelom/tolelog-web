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

interface Settled<T> {
    load: RemoteLoad<T>;
    data: T | null;
    error: string | null;
}

export function useRemoteData<T>(load: RemoteLoad<T>, failureMessage: string): RemoteData<T> {
    const [settled, setSettled] = useState<Settled<T> | null>(null);
    const [reloading, setReloading] = useState<boolean>(false);
    const running = useRef<AbortController | null>(null);

    const fetchInto = useCallback(async (controller: AbortController): Promise<void> => {
        const pending = load(controller.signal);
        if (!pending) return;
        try {
            const response = await pending;
            if (!controller.signal.aborted) setSettled({ load, data: response.data, error: null });
        } catch (err: unknown) {
            if (controller.signal.aborted || isAbortError(err)) return;
            setSettled(previous => ({ load, data: previous?.data ?? null, error: errorMessage(err, failureMessage) }));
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

    const reload = useCallback(async () => {
        setReloading(true);
        try {
            await start().done;
        } finally {
            setReloading(false);
        }
    }, [start]);

    const setData = useCallback<Dispatch<SetStateAction<T | null>>>(update => {
        setSettled(previous => previous && {
            ...previous,
            data: typeof update === 'function' ? (update as (data: T | null) => T | null)(previous.data) : update,
        });
    }, []);

    const isCurrent = settled?.load === load;
    return {
        data: settled?.data ?? null,
        loading: !isCurrent || reloading,
        error: isCurrent ? settled.error : null,
        reload,
        setData,
    };
}
