import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SERIES_API } from '../../lib/api';
import SeriesFormModal from './SeriesFormModal';
import { notify as toast } from '../../lib/notify';
import { Series } from '../../types';
import { errorMessage } from '../../lib/errorMessage';

interface ProfileSeriesSectionProps {
    seriesList: Series[];
    isOwner: boolean;
    token: string | null;
    onSeriesChanged: () => Promise<void>;
}

export default function ProfileSeriesSection({
    seriesList,
    isOwner,
    token,
    onSeriesChanged,
}: ProfileSeriesSectionProps) {
    const [seriesModalOpen, setSeriesModalOpen] = useState(false);
    const [editingSeries, setEditingSeries] = useState<Series | null>(null);
    const [deletingSeriesId, setDeletingSeriesId] = useState<number | null>(null);
    const [seriesError, setSeriesError] = useState('');

    const handleCreateSeries = async (title: string, description: string) => {
        if (!token) return;
        await SERIES_API.createSeries(title, description, token);
        setSeriesModalOpen(false);
        toast.success('시리즈를 만들었습니다.');
        await onSeriesChanged();
    };

    const handleUpdateSeries = async (title: string, description: string) => {
        if (!token || !editingSeries) return;
        await SERIES_API.updateSeries(editingSeries.id, title, description, token);
        setEditingSeries(null);
        toast.success('시리즈를 수정했습니다.');
        await onSeriesChanged();
    };

    const handleDeleteSeries = async (seriesId: number) => {
        if (!token) return;
        setSeriesError('');
        try {
            await SERIES_API.deleteSeries(seriesId, token);
            setDeletingSeriesId(null);
            toast.success('시리즈를 삭제했습니다.');
            await onSeriesChanged();
        } catch (err: unknown) {
            const msg = errorMessage(err, '시리즈 삭제에 실패했습니다.');
            setSeriesError(msg);
            toast.error(msg);
            setDeletingSeriesId(null);
        }
    };

    return (
        <>
            <div className="profile-series-section">
                {isOwner && (
                    <div className="profile-series-header">
                        <button
                            className="btn btn-primary profile-series-create-btn"
                            onClick={() => setSeriesModalOpen(true)}
                        >
                            + 새 시리즈
                        </button>
                    </div>
                )}

                {seriesError && (
                    <p className="profile-series-error">{seriesError}</p>
                )}

                {seriesList.length === 0 ? (
                    <div className="profile-status">
                        <p>아직 시리즈가 없습니다.</p>
                    </div>
                ) : (
                    seriesList.map((s: Series) => (
                        <div key={s.id} className="profile-series-card">
                            <Link to={`/series/${s.id}`} className="profile-series-card-link">
                                <h3 className="profile-series-title">{s.title}</h3>
                                {s.description && (
                                    <p className="profile-series-desc">{s.description}</p>
                                )}
                                <span className="profile-series-count">{s.post_count}개의 글</span>
                            </Link>
                            {isOwner && (
                                <div className="profile-series-card-actions">
                                    {deletingSeriesId === s.id ? (
                                        <div className="profile-series-delete-confirm">
                                            <span>삭제하시겠습니까?</span>
                                            <button className="profile-series-confirm-yes" onClick={() => handleDeleteSeries(s.id)}>확인</button>
                                            <button className="profile-series-confirm-no" onClick={() => setDeletingSeriesId(null)}>취소</button>
                                        </div>
                                    ) : (
                                        <>
                                            <button
                                                className="profile-series-edit-btn"
                                                onClick={() => setEditingSeries(s)}
                                            >
                                                편집
                                            </button>
                                            <button
                                                className="profile-series-delete-btn"
                                                onClick={() => setDeletingSeriesId(s.id)}
                                            >
                                                삭제
                                            </button>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>

            {seriesModalOpen && (
                <SeriesFormModal
                    onSubmit={handleCreateSeries}
                    onClose={() => setSeriesModalOpen(false)}
                />
            )}
            {editingSeries && (
                <SeriesFormModal
                    series={editingSeries}
                    onSubmit={handleUpdateSeries}
                    onClose={() => setEditingSeries(null)}
                />
            )}
        </>
    );
}
