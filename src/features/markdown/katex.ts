import { escapeHtml } from './text';

export interface KatexRenderer {
    renderToString(expr: string, options: { displayMode: boolean; throwOnError: boolean }): string;
}

let loaded: KatexRenderer | null = null;
let loading: Promise<KatexRenderer> | null = null;
const loadListeners = new Set<() => void>();

export function loadedKatex(): KatexRenderer | null {
    return loaded;
}

export function subscribeKatex(onLoad: () => void): () => void {
    loadListeners.add(onLoad);
    return () => { loadListeners.delete(onLoad); };
}

function loadKatex(): Promise<KatexRenderer> {
    loading ??= Promise.all([
        import('katex') as Promise<{ default?: KatexRenderer } & KatexRenderer>,
        import('katex/dist/katex.min.css'),
    ]).then(([module]) => {
        loaded = (module.default || module) as KatexRenderer;
        loadListeners.forEach(onLoad => queueMicrotask(onLoad));
        return loaded;
    });
    return loading;
}

export function renderMath(expr: string, displayMode: boolean, katex: KatexRenderer | null): string {
    if (!katex) {
        void loadKatex();
        const tag = displayMode ? 'div' : 'span';
        return `<${tag} class="math-pending">${escapeHtml(expr)}</${tag}>`;
    }
    try {
        return katex.renderToString(expr, { displayMode, throwOnError: false });
    } catch {
        return `<span class="katex-error">${escapeHtml(expr)}</span>`;
    }
}
