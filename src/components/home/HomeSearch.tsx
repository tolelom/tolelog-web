import { charCount, SEARCH_QUERY_MAX, SEARCH_QUERY_MIN } from '../../lib/api/limits';

interface HomeSearchProps {
    value: string;
    onChange: (value: string) => void;
    onClear: () => void;
}

export default function HomeSearch({ value, onChange, onClear }: HomeSearchProps) {
    const length = charCount(value.trim());
    const tooShort = length > 0 && length < SEARCH_QUERY_MIN;
    const tooLong = length > SEARCH_QUERY_MAX;

    return (
        <div className="home-search">
            <input
                type="text"
                className="home-search-input"
                placeholder="글 검색..."
                value={value}
                onChange={(event) => onChange(event.target.value)}
            />
            {tooShort && (
                <p className="home-search-hint">두 글자 이상 입력해 주세요.</p>
            )}
            {tooLong && (
                <p className="home-search-hint">{SEARCH_QUERY_MAX}자 이하로 입력해 주세요.</p>
            )}
            {value && (
                <button className="home-search-clear" onClick={onClear} aria-label="검색어 지우기">×</button>
            )}
        </div>
    );
}
