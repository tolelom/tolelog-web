import PageMeta from '../PageMeta';
import { ArticleJsonLd, BreadcrumbJsonLd } from '../StructuredData';
import { postPath } from '../../features/posts/slug';
import { firstHttpImage, plainTextExcerpt } from '../../features/posts/summary';
import { splitTags } from '../../features/posts/tags';
import type { Post } from '../../types';

interface PostMetaProps {
    post: Post;
}

export default function PostMeta({ post }: PostMetaProps) {
    const description = plainTextExcerpt(post.content);
    const image = firstHttpImage(post.content) ?? undefined;
    const tags = post.tags ? splitTags(post.tags) : [];
    const url = postPath({ id: post.id, title: post.title });

    return (
        <>
            <PageMeta
                title={post.title}
                description={description}
                canonical={url}
                ogImage={image}
                ogType="article"
                noindex={!post.is_public}
                article={{
                    publishedTime: post.created_at,
                    modifiedTime: post.updated_at,
                    author: post.author,
                    tags,
                }}
            />
            {post.is_public && (
                <>
                    <ArticleJsonLd
                        url={url}
                        title={post.title}
                        description={description}
                        authorName={post.author}
                        datePublished={post.created_at}
                        dateModified={post.updated_at}
                        image={image}
                        tags={tags}
                    />
                    <BreadcrumbJsonLd
                        items={[
                            { name: '홈', url: '/' },
                            { name: post.title, url },
                        ]}
                    />
                </>
            )}
        </>
    );
}
