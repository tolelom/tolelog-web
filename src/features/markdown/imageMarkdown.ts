const IMAGE_LINE_RE = /^(!\[([^\]]*)\]\(([^)]+)\))(?:\{width=([^}]+)\})?$/;

export interface ImageLine {
    alt: string;
    src: string;
    width: string | null;
}

export function formatImageLine(alt: string, src: string): string {
    return `![${alt}](${src})`;
}

export function parseImageLine(raw: string): ImageLine | null {
    const match = raw.trim().match(IMAGE_LINE_RE);
    return match ? { alt: match[2], src: match[3], width: match[4] || null } : null;
}

export function withImageWidth(raw: string, width: string | null): string | null {
    const match = raw.match(IMAGE_LINE_RE);
    if (!match) return null;
    return width ? `${match[1]}{width=${width}}` : match[1];
}
