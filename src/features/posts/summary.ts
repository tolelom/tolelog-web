const DESCRIPTION_MAX_LENGTH = 160;

export function plainTextExcerpt(content: string, maxLength: number = DESCRIPTION_MAX_LENGTH): string {
    return content
        .replace(/!\[.*?\]\([^)]*\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/#{1,6}\s+/g, '')
        .replace(/[*_~`>]/g, '')
        .replace(/\n+/g, ' ')
        .trim()
        .slice(0, maxLength);
}

export function firstHttpImage(content: string): string | null {
    const match = content.match(/!\[.*?\]\((https?:\/\/[^)]+)\)/);
    return match ? match[1] : null;
}
