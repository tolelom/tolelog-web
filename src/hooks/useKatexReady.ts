import { useEffect, useState } from 'react';
import { isKatexReady, subscribeKatexReady } from '../features/markdown';

export function useKatexReady(): number {
    const [version, setVersion] = useState<number>(isKatexReady() ? 1 : 0);

    useEffect(() => {
        if (isKatexReady()) return;
        return subscribeKatexReady(() => setVersion((v) => v + 1));
    }, []);

    return version;
}
