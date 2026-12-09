import { useCallback, useState } from 'react';
import { LIKE_API } from '../lib/api';
import { useBackgroundData, type BackgroundLoad } from './useBackgroundData';
import { useViewer } from './useViewer';
import { notify } from '../lib/notify';
import { errorMessage } from '../lib/errorMessage';
import type { LikeStatus, LikeToggle } from '../types';

export function useLike(postId: string | undefined, initialLikeCount: number) {
    const viewer = useViewer();
    const loadStatus = useCallback<BackgroundLoad<LikeStatus>>(
        signal => postId && viewer.id ? LIKE_API.getStatus(postId, { signal, token: viewer.token() }) : null,
        [postId, viewer],
    );
    const status = useBackgroundData(loadStatus, 'like status');
    const [toggled, setToggled] = useState<LikeToggle | null>(null);
    const [likeLoading, setLikeLoading] = useState(false);
    const liked = toggled?.liked ?? status?.liked ?? false;
    const likeCount = toggled?.like_count ?? initialLikeCount;

    const handleLike = async () => {
        const token = viewer.token();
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
