import { useEffect, useState } from 'react';
import { isAbortError } from '../lib/isAbortError';

export type BackgroundLoad<T> = (signal: AbortSignal) => Promise<{ data: T }> | null;

interface Loaded<T> {
    load: BackgroundLoad<T>;
    data: T;
}

export function useBackgroundData<T>(load: BackgroundLoad<T>, label: string): T | null {
    const [loaded, setLoaded] = useState<Loaded<T> | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        const pending = load(controller.signal);
        if (!pending) return;
        pending
            .then(response => {
                if (!controller.signal.aborted) setLoaded({ load, data: response.data });
            })
            .catch((error: unknown) => {
                if (!isAbortError(error)) console.warn(`${label}: failed to load:`, error);
            });
        return () => controller.abort();
    }, [load, label]);

    return loaded?.load === load ? loaded.data : null;
}
