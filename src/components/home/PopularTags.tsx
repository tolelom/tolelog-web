import type { TagInfo } from '../../lib/api';

interface PopularTagsProps {
    tags: TagInfo[];
    onSelect: (tag: string) => void;
}

export default function PopularTags({ tags, onSelect }: PopularTagsProps) {
    return (
        <div className="home-popular-tags">
            <h2 className="home-popular-tags-heading">인기 태그</h2>
            <div className="home-popular-tags-list">
                {tags.map(tag => (
                    <button
                        key={tag.name}
                        type="button"
                        className="home-popular-tag"
                        onClick={() => onSelect(tag.name)}
                        aria-label={`${tag.name} 태그로 필터링 (${tag.count}개)`}
                    >
                        {tag.name} <span className="home-popular-tag-count">{tag.count}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}
