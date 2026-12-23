import TocList from './TocList';
import type { TocItem } from '../../hooks/useTOC';

interface MobileTocProps {
    items: TocItem[];
    activeId: string | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function MobileToc({ items, activeId, open, onOpenChange }: MobileTocProps) {
    return (
        <div className="toc-mobile">
            <button className="toc-mobile-toggle" onClick={() => onOpenChange(!open)}>목차 {open ? '▲' : '▼'}</button>
            {open && (
                <TocList items={items} activeId={activeId} className="toc-mobile-list" onNavigate={() => onOpenChange(false)} />
            )}
        </div>
    );
}
