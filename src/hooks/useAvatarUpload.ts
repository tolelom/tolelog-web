import { useState, type ChangeEvent } from 'react';
import { compressImage, validateImageFile } from '../features/images/imageUpload';
import { USER_API } from '../lib/api';
import { errorMessage } from '../lib/errorMessage';
import { notify as toast } from '../lib/notify';

export function useAvatarUpload(token: string | null, onUploaded: (avatarUrl: string) => void) {
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');

    const showFailure = (message: string) => {
        setError(message);
        toast.error(message);
    };

    const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !token) return;

        const validation = validateImageFile(file);
        if (!validation.valid) {
            showFailure(validation.error || '유효하지 않은 이미지입니다.');
            return;
        }

        setUploading(true);
        setError('');
        try {
            const result = await USER_API.uploadAvatar(await compressImage(file), token);
            onUploaded(result.data.avatar_url);
            toast.success('프로필 이미지를 변경했습니다.');
        } catch (err: unknown) {
            showFailure(errorMessage(err, '프로필 이미지 업로드에 실패했습니다'));
        } finally {
            setUploading(false);
            event.target.value = '';
        }
    };

    return { uploading, error, handleFileChange };
}
