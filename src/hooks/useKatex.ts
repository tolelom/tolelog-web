import { useSyncExternalStore } from 'react';
import { loadedKatex, subscribeKatex, type KatexRenderer } from '../features/markdown';

export function useKatex(): KatexRenderer | null {
    return useSyncExternalStore(subscribeKatex, loadedKatex, () => null);
}
