import type { LoaderFunctionArgs } from 'react-router-dom';
import type { PostListItem } from '../types';
import { parsePostSlugId } from '../features/posts/slug';
import { findPublicPostMeta } from '../features/posts/meta';

export async function loader({ params }: LoaderFunctionArgs): Promise<PostListItem | null> {
    const parsed = parsePostSlugId(params.postId);
    return parsed ? findPublicPostMeta(parsed.id) : null;
}
