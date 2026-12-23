export type ProfileTabName = 'posts' | 'series';

interface ProfileTabsProps {
    active: ProfileTabName;
    postCount: number;
    seriesCount: number;
    onSelect: (tab: ProfileTabName) => void;
}

export default function ProfileTabs({ active, postCount, seriesCount, onSelect }: ProfileTabsProps) {
    return (
        <div className="profile-tabs">
            <ProfileTab label="글" count={postCount} active={active === 'posts'} onClick={() => onSelect('posts')} />
            <ProfileTab label="시리즈" count={seriesCount} active={active === 'series'} onClick={() => onSelect('series')} />
        </div>
    );
}

interface ProfileTabProps {
    label: string;
    count: number;
    active: boolean;
    onClick: () => void;
}

function ProfileTab({ label, count, active, onClick }: ProfileTabProps) {
    return (
        <button className={`profile-tab${active ? ' profile-tab-active' : ''}`} onClick={onClick}>
            {label} {count > 0 && <span className="profile-tab-count">{count}</span>}
        </button>
    );
}
