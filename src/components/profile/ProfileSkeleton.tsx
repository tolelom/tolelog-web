export default function ProfileSkeleton() {
    return (
        <div className="profile-page">
            <div className="profile-info">
                <div className="skeleton skeleton-circle skeleton-h-80 skeleton-mx-auto skeleton-mb-16" />
                <div className="skeleton skeleton-text-lg skeleton-w-120 skeleton-mx-auto skeleton-mb-16" />
                <div className="skeleton-stats-row">
                    <div className="skeleton skeleton-w-40 skeleton-h-28" />
                    <div className="skeleton skeleton-w-40 skeleton-h-28" />
                </div>
            </div>
            <div className="skeleton-list">
                {Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="skeleton-card">
                        <div className="skeleton skeleton-text-lg skeleton-w-65p" />
                        <div className="skeleton-meta-row">
                            <div className="skeleton skeleton-text-sm skeleton-w-70" />
                            <div className="skeleton skeleton-text-sm skeleton-w-50" />
                        </div>
                        <div className="skeleton skeleton-text skeleton-w-90p" />
                    </div>
                ))}
            </div>
        </div>
    );
}
