interface ProfileTagCloudProps {
    tagCounts: [string, number][];
    onSelect: (tag: string) => void;
}

export default function ProfileTagCloud({ tagCounts, onSelect }: ProfileTagCloudProps) {
    return (
        <div className="profile-tag-cloud">
            <h3 className="profile-tag-cloud-title">태그</h3>
            <div className="profile-tag-cloud-list">
                {tagCounts.map(([tagName, count]) => (
                    <button
                        key={tagName}
                        type="button"
                        className="tag-chip tag-chip-btn"
                        onClick={() => onSelect(tagName)}
                    >
                        {tagName} <span className="tag-count">{count}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}
