import { parseImageLine } from './imageMarkdown';

export interface HeadingBlock {
    type: 'heading';
    level: number;
    text: string;
    raw: string;
}

export interface ParagraphBlock {
    type: 'paragraph';
    text: string;
    raw: string;
}

export interface CodeBlock {
    type: 'code';
    lang: string;
    code: string;
    raw: string;
}

export interface MathBlock {
    type: 'math_block';
    expr: string;
    raw: string;
}

export interface BlockquoteBlock {
    type: 'blockquote';
    text: string;
    raw: string;
}

export interface ChecklistItem {
    checked: boolean;
    text: string;
}

export interface ChecklistBlock {
    type: 'checklist';
    items: ChecklistItem[];
    raw: string;
}

export interface UnorderedListBlock {
    type: 'unordered_list';
    items: string[];
    raw: string;
}

export interface OrderedListBlock {
    type: 'ordered_list';
    items: string[];
    raw: string;
}

export interface TableBlock {
    type: 'table';
    headers: string[];
    alignments: string[];
    rows: string[][];
    raw: string;
}

export interface HrBlock {
    type: 'hr';
    raw: string;
}

export interface ImageBlock {
    type: 'image';
    alt: string;
    src: string;
    width: string | null;
    raw: string;
}

export interface FootnoteDefBlock {
    type: 'footnote_def';
    id: string;
    text: string;
    raw: string;
}

export type Block =
    | HeadingBlock
    | ParagraphBlock
    | CodeBlock
    | MathBlock
    | BlockquoteBlock
    | ChecklistBlock
    | UnorderedListBlock
    | OrderedListBlock
    | TableBlock
    | HrBlock
    | ImageBlock
    | FootnoteDefBlock;

const FOOTNOTE_DEF_RE = /^\[\^([\w-]+)\]:\s+(.+)$/;
const HR_RE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const HEADING_RE = /^(#{1,6})\s+(.*)$/;
const TABLE_DELIMITER_RE = /^\|[\s:-]+\|/;
const CHECKLIST_RE = /^\s*[-*+]\s+\[[ xX]\]\s/;
const CHECKLIST_ITEM_RE = /^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/;
const UNORDERED_RE = /^\s*[-*+]\s+/;
const ORDERED_RE = /^\s*\d+\.\s+/;

const isMathFence = (line: string) => line.trim().startsWith('$$');
const isCodeFence = (line: string) => line.trimStart().startsWith('```');
const isQuoteLine = (line: string) => line.trimStart().startsWith('>');
const isBlank = (line: string) => line.trim() === '';

function isTableLine(line: string): boolean {
    const trimmed = line.trim();
    return trimmed.startsWith('|') && trimmed.endsWith('|');
}

function startsTable(lines: string[], index: number): boolean {
    return isTableLine(lines[index])
        && index + 1 < lines.length
        && isTableLine(lines[index + 1])
        && TABLE_DELIMITER_RE.test(lines[index + 1].trim());
}

function isBlockStart(lines: string[], index: number): boolean {
    const line = lines[index];
    return isBlank(line)
        || FOOTNOTE_DEF_RE.test(line)
        || isMathFence(line)
        || isCodeFence(line)
        || HR_RE.test(line)
        || HEADING_RE.test(line)
        || parseImageLine(line) !== null
        || startsTable(lines, index)
        || isQuoteLine(line)
        || CHECKLIST_RE.test(line)
        || UNORDERED_RE.test(line)
        || ORDERED_RE.test(line);
}

export function parseBlocks(text: string): Block[] {
    if (!text) return [];

    const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    const blocks: Block[] = [];
    let i = 0;

    while (i < lines.length) {
        const line = lines[i];

        if (isBlank(line)) {
            i++;
            continue;
        }

        const footnoteDefMatch = line.match(FOOTNOTE_DEF_RE);
        if (footnoteDefMatch) {
            const id = footnoteDefMatch[1];
            const fnText = footnoteDefMatch[2];
            blocks.push({
                type: 'footnote_def',
                id,
                text: fnText,
                raw: line,
            });
            i++;
            continue;
        }

        if (isMathFence(line)) {
            const isOneLine = line.trim().endsWith('$$') && line.trim().length > 4;
            if (isOneLine) {
                const expr = line.trim().slice(2, -2).trim();
                blocks.push({ type: 'math_block', expr, raw: line });
                i++;
                continue;
            }
            const mathLines: string[] = [];
            i++;
            while (i < lines.length && !isMathFence(lines[i])) {
                mathLines.push(lines[i]);
                i++;
            }
            const raw = '$$\n' + mathLines.join('\n') + '\n$$';
            blocks.push({ type: 'math_block', expr: mathLines.join('\n'), raw });
            i++;
            continue;
        }

        if (isCodeFence(line)) {
            const indent = line.length - line.trimStart().length;
            const langMatch = line.trimStart().slice(3).trim();
            const lang = langMatch || '';
            const codeLines: string[] = [];
            i++;
            while (i < lines.length) {
                if (isCodeFence(lines[i]) && (lines[i].trim().length - lines[i].trimStart().length <= indent || lines[i].trim() === '```')) {
                    break;
                }
                codeLines.push(lines[i]);
                i++;
            }
            const raw = '```' + langMatch + '\n' + codeLines.join('\n') + '\n```';
            blocks.push({ type: 'code', lang, code: codeLines.join('\n'), raw });
            i++;
            continue;
        }

        if (HR_RE.test(line)) {
            blocks.push({ type: 'hr', raw: line });
            i++;
            continue;
        }

        const headingMatch = line.match(HEADING_RE);
        if (headingMatch) {
            blocks.push({
                type: 'heading',
                level: headingMatch[1].length,
                text: headingMatch[2],
                raw: line,
            });
            i++;
            continue;
        }

        const image = parseImageLine(line);
        if (image) {
            blocks.push({ type: 'image', ...image, raw: line });
            i++;
            continue;
        }

        if (startsTable(lines, i)) {
            const tableLines: string[] = [];
            while (i < lines.length && isTableLine(lines[i])) {
                tableLines.push(lines[i]);
                i++;
            }
            const headerCells = parseTableRow(tableLines[0]);
            const alignments = parseTableAlignments(tableLines[1]);
            const bodyRows = tableLines.slice(2).map(parseTableRow);
            blocks.push({
                type: 'table',
                headers: headerCells,
                alignments,
                rows: bodyRows,
                raw: tableLines.join('\n'),
            });
            continue;
        }

        if (isQuoteLine(line)) {
            const quoteLines: string[] = [];
            while (i < lines.length && (isQuoteLine(lines[i]) || (!isBlank(lines[i]) && quoteLines.length > 0 && !lines[i].trimStart().startsWith('#')))) {
                quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
                i++;
            }
            blocks.push({
                type: 'blockquote',
                text: quoteLines.join('\n'),
                raw: quoteLines.map(l => '> ' + l).join('\n'),
            });
            continue;
        }

        if (CHECKLIST_RE.test(line)) {
            const checkItems: { checked: boolean; text: string }[] = [];
            while (i < lines.length && CHECKLIST_RE.test(lines[i])) {
                const match = lines[i].match(CHECKLIST_ITEM_RE);
                if (match) {
                    checkItems.push({
                        checked: match[1].toLowerCase() === 'x',
                        text: match[2],
                    });
                }
                i++;
            }
            const raw = checkItems.map(item =>
                `- [${item.checked ? 'x' : ' '}] ${item.text}`
            ).join('\n');
            blocks.push({ type: 'checklist', items: checkItems, raw });
            continue;
        }

        if (UNORDERED_RE.test(line)) {
            const listResult = parseList(lines, i, 'unordered');
            blocks.push(listResult.block);
            i = listResult.nextIndex;
            continue;
        }

        if (ORDERED_RE.test(line)) {
            const listResult = parseList(lines, i, 'ordered');
            blocks.push(listResult.block);
            i = listResult.nextIndex;
            continue;
        }

        const paraLines: string[] = [];
        while (i < lines.length && !isBlockStart(lines, i)) {
            paraLines.push(lines[i]);
            i++;
        }
        if (paraLines.length === 0) {
            paraLines.push(line);
            i++;
        }
        blocks.push({
            type: 'paragraph',
            text: paraLines.join('\n'),
            raw: paraLines.join('\n'),
        });
    }

    return blocks;
}

function parseTableRow(line: string): string[] {
    return line.trim().slice(1, -1).split('|').map(cell => cell.trim());
}

function parseTableAlignments(line: string): string[] {
    return line.trim().slice(1, -1).split('|').map(cell => {
        const trimmed = cell.trim();
        if (trimmed.startsWith(':') && trimmed.endsWith(':')) return 'center';
        if (trimmed.endsWith(':')) return 'right';
        return 'left';
    });
}

interface ListParseResult {
    block: Block;
    nextIndex: number;
}

function parseList(lines: string[], startIndex: number, type: 'ordered' | 'unordered'): ListParseResult {
    const items: string[] = [];
    let i = startIndex;
    const pattern = type === 'ordered' ? ORDERED_RE : UNORDERED_RE;

    while (i < lines.length) {
        const line = lines[i];
        if (isBlank(line)) {
            if (i + 1 < lines.length && pattern.test(lines[i + 1])) {
                i++;
                continue;
            }
            break;
        }
        if (pattern.test(line)) {
            const content = line.replace(pattern, '');
            items.push(content);
            i++;
        } else if (line.startsWith('  ') || line.startsWith('\t')) {
            if (items.length > 0) {
                items[items.length - 1] += '\n' + line.trim();
            }
            i++;
        } else {
            break;
        }
    }

    const raw = lines.slice(startIndex, i).join('\n');
    return {
        block: { type: type === 'ordered' ? 'ordered_list' : 'unordered_list', items, raw } as Block,
        nextIndex: i,
    };
}
