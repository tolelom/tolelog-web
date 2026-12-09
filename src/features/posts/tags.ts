export function splitTags(tags: string): string[] {
    return tags.split(',').map(t => t.trim()).filter(Boolean);
}
