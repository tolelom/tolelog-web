interface ActiveFilterProps {
    label: string;
    value: string;
    onClear: () => void;
}

export default function ActiveFilter({ label, value, onClear }: ActiveFilterProps) {
    return (
        <div className="home-tag-filter">
            <span>{label}: <strong>{value}</strong></span>
            <button className="home-tag-clear" onClick={onClear}>×</button>
        </div>
    );
}
