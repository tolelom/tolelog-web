import { useRef, type ChangeEvent, type KeyboardEvent } from 'react';
import { resolveAssetUrl } from '../../lib/assetUrl';
import type { User } from '../../types';

interface ProfileAvatarProps {
    profile: User;
    editable: boolean;
    uploading: boolean;
    onFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
}

export default function ProfileAvatar({ profile, editable, uploading, onFileChange }: ProfileAvatarProps) {
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const openFilePicker = () => {
        if (editable) fileInputRef.current?.click();
    };

    const openWithKeyboard = (event: KeyboardEvent) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        openFilePicker();
    };

    return (
        <div
            className={`profile-avatar${editable ? ' profile-avatar-editable' : ''}`}
            onClick={openFilePicker}
            role={editable ? 'button' : undefined}
            tabIndex={editable ? 0 : undefined}
            aria-label={editable ? '프로필 사진 변경' : undefined}
            onKeyDown={editable ? openWithKeyboard : undefined}
        >
            {profile.avatar_url ? (
                <img
                    src={resolveAssetUrl(profile.avatar_url)}
                    alt={profile.username}
                    className="profile-avatar-img"
                />
            ) : (
                profile.username.charAt(0).toUpperCase()
            )}
            {editable && (
                <div className="profile-avatar-overlay">
                    {uploading ? '...' : '변경'}
                </div>
            )}
            {editable && (
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    onChange={onFileChange}
                    style={{ display: 'none' }}
                />
            )}
        </div>
    );
}
