import { useEffect } from 'react';

export function useLeaveWarning(hasContent: boolean) {
    useEffect(() => {
        if (!hasContent) return;
        const warnBeforeLeaving = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warnBeforeLeaving);
        return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
    }, [hasContent]);
}
