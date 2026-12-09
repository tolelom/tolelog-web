import { useCallback, useState } from 'react';
import { SERIES_API } from '../lib/api';
import { useBackgroundData, type BackgroundLoad } from './useBackgroundData';
import { useViewer } from './useViewer';
import { SeriesNav, SeriesDetail } from '../types';

export function useSeriesNav(postId: string | undefined) {
    const viewer = useViewer();
    const loadSeriesNav = useCallback<BackgroundLoad<SeriesNav | null>>(
        signal => postId ? SERIES_API.getSeriesNav(postId, { signal, token: viewer.token() }) : null,
        [postId, viewer],
    );
    const seriesNav = useBackgroundData(loadSeriesNav, 'series nav');
    const [seriesTocOpen, setSeriesTocOpen] = useState(false);
    const [seriesDetail, setSeriesDetail] = useState<SeriesDetail | null>(null);

    const toggleSeriesToc = () => {
        const next = !seriesTocOpen;
        setSeriesTocOpen(next);
        if (next && !seriesDetail && seriesNav) {
            SERIES_API.getSeries(seriesNav.series_id, { token: viewer.token() })
                .then(response => { if (response.data) setSeriesDetail(response.data); })
                .catch((err) => console.warn('series-nav: failed to load detail:', err));
        }
    };

    return { seriesNav, seriesTocOpen, seriesDetail, toggleSeriesToc };
}
