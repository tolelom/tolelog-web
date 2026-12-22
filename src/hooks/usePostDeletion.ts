import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { POST_API } from '../lib/api';
import { invalidatePostCaches } from '../lib/api/cache';
import { errorMessage } from '../lib/errorMessage';
import { useReturnFocus } from './useReturnFocus';
import { useToast } from './useToast';

export function usePostDeletion(postId: string | undefined, token: string | null) {
    const navigate = useNavigate();
    const { toast } = useToast();
    const [confirming, setConfirming] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState('');

    useReturnFocus(confirming);

    const ask = () => setConfirming(true);

    const cancel = () => {
        setConfirming(false);
        setError('');
    };

    const confirm = async () => {
        if (!postId || !token) return;
        setDeleting(true);
        setError('');
        try {
            await POST_API.deletePost(postId, token);
            invalidatePostCaches();
            toast.success('글을 삭제했습니다.');
            navigate('/');
        } catch (err: unknown) {
            const message = errorMessage(err, '글 삭제에 실패했습니다.');
            setError(message);
            toast.error(message);
            setConfirming(false);
        } finally {
            setDeleting(false);
        }
    };

    return { confirming, deleting, error, ask, cancel, confirm };
}
