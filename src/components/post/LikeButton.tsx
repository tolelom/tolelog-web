interface LikeButtonProps {
    liked: boolean;
    count: number;
    loading: boolean;
    loggedIn: boolean;
    onToggle: () => void;
}

export default function LikeButton({ liked, count, loading, loggedIn, onToggle }: LikeButtonProps) {
    return (
        <div className="post-like-section">
            <button className={`post-like-btn${liked ? ' post-like-btn-active' : ''}`} onClick={onToggle} disabled={!loggedIn || loading} title={loggedIn ? (liked ? '좋아요 취소' : '좋아요') : '로그인 후 이용 가능'}>
                <span className="post-like-icon">{liked ? '♥' : '♡'}</span>
                <span className="post-like-count">{count}</span>
            </button>
        </div>
    );
}
