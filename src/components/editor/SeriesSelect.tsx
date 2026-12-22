import type { Series } from '../../types';

interface SeriesSelectProps {
    seriesList: Series[];
    selectedId: string;
    onSelect: (seriesId: string) => void;
}

export default function SeriesSelect({ seriesList, selectedId, onSelect }: SeriesSelectProps) {
    return (
        <div className="series-section">
            <select
                className="series-select"
                value={selectedId}
                onChange={(event) => onSelect(event.target.value)}
            >
                <option value="">시리즈 없음</option>
                {seriesList.map(series => (
                    <option key={series.id} value={String(series.id)}>{series.title}</option>
                ))}
            </select>
        </div>
    );
}
