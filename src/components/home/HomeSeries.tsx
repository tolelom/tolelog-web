import { Link } from 'react-router-dom';
import type { Series } from '../../types';

interface HomeSeriesProps {
    seriesList: Series[];
}

export default function HomeSeries({ seriesList }: HomeSeriesProps) {
    return (
        <div className="home-series-section">
            <h2 className="home-series-heading">시리즈</h2>
            <div className="home-series-list">
                {seriesList.map(series => (
                    <Link key={series.id} to={`/series/${series.id}`} className="home-series-card">
                        <span className="home-series-title">{series.title}</span>
                        <span className="home-series-count">{series.post_count}편</span>
                    </Link>
                ))}
            </div>
        </div>
    );
}
