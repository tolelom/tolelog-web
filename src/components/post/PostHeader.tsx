import { useNavigate } from 'react-router-dom';
import { formatDateLong } from '../../lib/format';
import type { Post } from '../../types';

interface PostHeaderProps {
    post: Post;
}

export default function PostHeader({ post }: PostHeaderProps) {
    const navigate = useNavigate();
    const createdAt = formatDateLong(post.created_at);
    const updatedAt = formatDateLong(post.updated_at);

    return (
        <header className="post-header">
            <h1 className="post-title">{post.title}</h1>
            <div className="post-meta">
                <button type="button" className="author" onClick={() => navigate(`/user/${post.user_id}`)}>{post.author}</button>
                <span className="separator">•</span>
                <span className="date">{createdAt}</span>
                {updatedAt && createdAt !== updatedAt && (<><span className="separator">•</span><span className="updated">수정: {updatedAt}</span></>)}
                {post.view_count > 0 && (<><span className="separator">•</span><span className="views">조회 {post.view_count}</span></>)}
            </div>
        </header>
    );
}
