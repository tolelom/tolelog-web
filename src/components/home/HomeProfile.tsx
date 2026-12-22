import { Link } from 'react-router-dom';
import { resolveAssetUrl } from '../../lib/assetUrl';
import type { User } from '../../types';

interface HomeProfileProps {
    profile: User;
    seriesCount: number;
}

export default function HomeProfile({ profile, seriesCount }: HomeProfileProps) {
    return (
        <div className="home-profile">
            {profile.avatar_url ? (
                <img
                    src={resolveAssetUrl(profile.avatar_url)}
                    alt={profile.username}
                    className="home-profile-avatar"
                />
            ) : (
                <div className="home-profile-avatar-fallback">
                    {profile.username.charAt(0).toUpperCase()}
                </div>
            )}
            <div className="home-profile-info">
                <Link to={`/user/${profile.id}`} className="home-profile-name">
                    {profile.username}
                </Link>
                <div className="home-profile-stats">
                    {seriesCount > 0 && (
                        <span>시리즈 <span className="home-profile-stat-value">{seriesCount}</span></span>
                    )}
                </div>
            </div>
        </div>
    );
}
