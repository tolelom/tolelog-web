export default function HomePostListSkeleton() {
    return (
        <div className="home-skeleton-list">
            {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="skeleton-card">
                    <div className="skeleton skeleton-text-lg skeleton-w-70p" />
                    <div className="skeleton-meta-row">
                        <div className="skeleton skeleton-text-sm skeleton-w-60" />
                        <div className="skeleton skeleton-text-sm skeleton-w-80" />
                    </div>
                    <div className="skeleton skeleton-text skeleton-w-full" />
                    <div className="skeleton skeleton-text skeleton-w-60p" />
                </div>
            ))}
        </div>
    );
}
