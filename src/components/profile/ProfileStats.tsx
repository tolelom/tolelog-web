interface ProfileStatsProps {
    postCount: number;
    memberDays: number;
    seriesCount: number;
}

export default function ProfileStats({ postCount, memberDays, seriesCount }: ProfileStatsProps) {
    return (
        <div className="profile-stats">
            <ProfileStat value={postCount} label="글" />
            <ProfileStat value={memberDays} label="일째" />
            <ProfileStat value={seriesCount} label="시리즈" />
        </div>
    );
}

function ProfileStat({ value, label }: { value: number; label: string }) {
    return (
        <div className="profile-stat-item">
            <span className="profile-stat-value">{value}</span>
            <span className="profile-stat-label">{label}</span>
        </div>
    );
}
