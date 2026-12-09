import { useCallback, useState } from 'react';
import { LIKE_API } from '../lib/api';
import { useBackgroundData, type BackgroundLoad } from './useBackgroundData';
import { notify } from '../lib/notify';
import { errorMessage } from '../lib/errorMessage';
import type { LikeStatus, LikeToggle } from '../types';

export function useLike(postId: string | undefined, token: string | null, initialLikeCount: number) {
    const loadStatus = useCallback<BackgroundLoad<LikeStatus>>(
        signal => postId && token ? LIKE_API.getStatus(postId, { signal, token }) : null,
        [postId, token],
    );
    const status = useBackgroundData(loadStatus, 'like status');
    const [toggled, setToggled] = useState<LikeToggle | null>(null);
    const [likeLoading, setLikeLoading] = useState(false);
    const liked = toggled?.liked ?? status?.liked ?? false;
    const likeCount = toggled?.like_count ?? initialLikeCount;

    const handleLike = async () => {
        if (!token || !postId || likeLoading) return;
        setLikeLoading(true);
        try {
            const response = await LIKE_API.toggle(postId, token);
            if (response.data) setToggled(response.data);
        } catch (err: unknown) {
            notify.error(errorMessage(err, '좋아요 처리에 실패했습니다.'));
        } finally { setLikeLoading(false); }
    };

    return { liked, likeCount, likeLoading, handleLike };
}
