import { useEffect, useState } from 'react';
import { isAbortError } from '../lib/isAbortError';

export type BackgroundLoad<T> = (signal: AbortSignal) => Promise<{ data: T }> | null;

export function useBackgroundData<T>(load: BackgroundLoad<T>, label: string): T | null {
    const [data, setData] = useState<T | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        const pending = load(controller.signal);
        if (!pending) {
            setData(null);
            return;
        }
        pending
            .then(response => setData(response.data))
            .catch((error: unknown) => {
                if (!isAbortError(error)) console.warn(`${label}: failed to load:`, error);
            });
        return () => controller.abort();
    }, [load, label]);

    return data;
}
