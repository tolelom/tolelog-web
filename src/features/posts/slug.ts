
const SLUG_MAX_RUNES = 60;

export function slugify(title: string): string {
    if (!title) return '';

    let out = '';
    let lastWasHyphen = false;

    for (const ch of title.trim()) {
        if (isLetterOrDigit(ch)) {
            out += ch.toLowerCase();
            lastWasHyphen = false;
        } else if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '_' || ch === '-') {
            if (out.length > 0 && !lastWasHyphen) {
                out += '-';
                lastWasHyphen = true;
            }
        }
    }

    out = out.replace(/-+$/, '');

    const runes = Array.from(out);
    if (runes.length > SLUG_MAX_RUNES) {
        out = runes.slice(0, SLUG_MAX_RUNES).join('').replace(/-+$/, '');
    }
    return out;
}

export function postPath(post: { id: number; title: string }): string {
    const slug = slugify(post.title);
    if (!slug) return `/post/${post.id}`;
    return `/post/${slug}-${post.id}`;
}

export function parsePostSlugId(slugAndId: string | undefined): { id: number; slug?: string } | null {
    if (!slugAndId) return null;
    const match = slugAndId.match(/^(?:(.+)-)?(\d+)$/);
    if (!match) return null;
    const id = parseInt(match[2], 10);
    if (Number.isNaN(id) || id <= 0) return null;
    return match[1] ? { id, slug: match[1] } : { id };
}

const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
function isLetterOrDigit(ch: string): boolean {
    return LETTER_OR_DIGIT.test(ch);
}
