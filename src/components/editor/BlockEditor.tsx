import React, { useState, useRef, useEffect, useCallback, useImperativeHandle, forwardRef } from 'react';
import { parseBlocks, renderBlock, FORMAT_MARKS, SHORTCUT_FORMATS, formatImageLine, parseImageLine, withImageWidth, type KatexRenderer } from '../../features/markdown';
import { useKatex } from '../../hooks/useKatex';
import { validateImageFile, compressImage, uploadImageToServer } from '../../features/images/imageUpload';
import { useCopyCodeBlock } from '../../hooks/useCopyCodeBlock';
import DOMPurify from 'dompurify';
import ImageBlockEditor from './ImageBlockEditor';
import { errorMessage } from '../../lib/errorMessage';
import './BlockEditor.css';

const BLOCK_SEPARATOR = '\n\n';
const BUTTON_PRESS_GRACE_MS = 100;

interface EditorBlock {
    id: string;
    raw: string;
}

type BlockElement = HTMLTextAreaElement | HTMLDivElement;

export interface BlockEditorHandle {
    wrapSelection: (before: string, after: string) => void;
}

export type InsertImage = (src: string, fileName: string) => void;

interface BlockEditorProps {
    content: string;
    onChange: (raw: string) => void;
    onImageInsert?: React.MutableRefObject<InsertImage | null>;
    token?: string | null;
}

const BlockEditor = forwardRef<BlockEditorHandle, BlockEditorProps>(function BlockEditor({ content, onChange, onImageInsert, token }, ref) {
    const [blocks, setBlocks] = useState<EditorBlock[]>(() => initBlocks(content));
    const [activeIndex, setActiveIndex] = useState<number | null>(null);
    const [isDragOver, setIsDragOver] = useState<boolean>(false);
    const [uploadError, setUploadError] = useState<string>('');
    const katex = useKatex();
    const blocksRef = useRef<EditorBlock[]>(blocks);
    const blockElements = useRef<Record<number, BlockElement | null>>({});
    const containerRef = useRef<HTMLDivElement>(null);
    const blocksContent = useRef<string>(content);
    const pendingCursorPos = useRef<number | null>(null);

    useEffect(() => {
        if (content === blocksContent.current) return;
        blocksContent.current = content;
        const next = initBlocks(content);
        blocksRef.current = next;
        setBlocks(next);
    }, [content]);

    useEffect(() => {
        if (activeIndex === null) return;
        const element = blockElements.current[activeIndex];
        if (!element) return;
        element.focus();
        if (element instanceof HTMLTextAreaElement) {
            if (pendingCursorPos.current !== null) {
                element.selectionStart = pendingCursorPos.current;
                element.selectionEnd = pendingCursorPos.current;
                pendingCursorPos.current = null;
            }
            autoResize(element);
        }
    }, [activeIndex, blocks]);

    const commit = useCallback((next: EditorBlock[]) => {
        const raw = next.map(block => block.raw).join(BLOCK_SEPARATOR);
        blocksRef.current = next;
        blocksContent.current = raw;
        setBlocks(next);
        onChange(raw);
    }, [onChange]);

    const openBlock = (index: number, cursor: number | null) => {
        pendingCursorPos.current = cursor;
        setActiveIndex(index);
    };

    const handleImageResize = (index: number, width: string | null) => {
        const current = blocksRef.current;
        const resized = withImageWidth(current[index].raw, width);
        if (resized === null) return;
        commit(withBlockReplaced(current, index, resized));
    };

    const updateBlock = useCallback((index: number, raw: string) => {
        commit(withBlockReplaced(blocksRef.current, index, raw));
    }, [commit]);

    const wrapSelection = useCallback((before: string, after: string) => {
        if (activeIndex === null) return;
        const textarea = blockElements.current[activeIndex];
        if (!(textarea instanceof HTMLTextAreaElement)) return;

        const { selectionStart: start, selectionEnd: end, value: text } = textarea;
        updateBlock(activeIndex, text.slice(0, start) + before + text.slice(start, end) + after + text.slice(end));
        selectAfterRender(textarea, start + before.length, end + before.length);
    }, [activeIndex, updateBlock]);

    useImperativeHandle(ref, () => ({ wrapSelection }), [wrapSelection]);

    const handleEmptyAreaClick = () => {
        const current = blocksRef.current;
        const lastIndex = current.length - 1;
        if (lastIndex >= 0 && current[lastIndex].raw.trim() === '') {
            setActiveIndex(lastIndex);
            return;
        }
        commit(withBlockInserted(current, current.length, ''));
        setActiveIndex(current.length);
    };

    const splitAtCursor = (index: number, raw: string, cursor: number) => {
        commit(withBlockSplit(blocksRef.current, index, raw.slice(0, cursor), raw.slice(cursor)));
        openBlock(index + 1, 0);
    };

    const exitCodeBlock = (index: number, raw: string) => {
        commit(withBlockSplit(blocksRef.current, index, withoutLastLine(raw), ''));
        openBlock(index + 1, 0);
    };

    const removeFirstBlock = () => {
        commit(blocksRef.current.slice(1));
        openBlock(0, null);
    };

    const mergeIntoPrevious = (index: number) => {
        const current = blocksRef.current;
        const joinPoint = current[index - 1].raw.length;
        commit(withBlockMerged(current, index));
        openBlock(index - 1, joinPoint);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>, index: number) => {
        const textarea = event.currentTarget;
        const raw = blocks[index]?.raw || '';

        const shortcut = (event.ctrlKey || event.metaKey) ? SHORTCUT_FORMATS[event.key.toLowerCase()] : undefined;
        if (shortcut) {
            event.preventDefault();
            wrapSelection(...FORMAT_MARKS[shortcut]);
            return;
        }

        if (event.key === 'Enter' && !event.shiftKey) {
            if (isCodeBlock(raw)) {
                if (!isOnTrailingEmptyLine(raw, textarea.selectionStart)) return;
                event.preventDefault();
                exitCodeBlock(index, raw);
                return;
            }
            event.preventDefault();
            splitAtCursor(index, raw, textarea.selectionStart);
            return;
        }

        if (event.key === 'Backspace' && isCursorAtStart(textarea)) {
            if (raw === '' && index === 0 && blocks.length > 1) {
                event.preventDefault();
                removeFirstBlock();
            } else if (index > 0) {
                event.preventDefault();
                mergeIntoPrevious(index);
            }
            return;
        }

        if (event.key === 'ArrowUp' && textarea.selectionStart === 0 && index > 0) {
            event.preventDefault();
            setActiveIndex(index - 1);
            return;
        }

        if (event.key === 'ArrowDown' && textarea.selectionStart === textarea.value.length && index < blocks.length - 1) {
            event.preventDefault();
            setActiveIndex(index + 1);
        }
    };

    const handleInput = (event: React.ChangeEvent<HTMLTextAreaElement>, index: number) => {
        updateBlock(index, event.target.value);
        autoResize(event.target);
    };

    const isInsideEditor = (target: EventTarget | null): boolean => !!containerRef.current?.contains(target as Node);

    const deactivateOnBlur = (event: React.FocusEvent, index: number) => {
        if (isInsideEditor(event.relatedTarget)) return;
        setTimeout(() => {
            setActiveIndex(previous => previous === index ? null : previous);
        }, BUTTON_PRESS_GRACE_MS);
    };

    const insertImage = useCallback<InsertImage>((src, fileName) => {
        const current = blocksRef.current;
        const insertAt = activeIndex !== null ? activeIndex + 1 : current.length;
        commit(withBlockInserted(current, insertAt, formatImageLine(fileName, src)));
        setActiveIndex(null);
    }, [activeIndex, commit]);

    useEffect(() => {
        if (onImageInsert) {
            onImageInsert.current = insertImage;
        }
    }, [insertImage, onImageInsert]);

    useCopyCodeBlock(containerRef);

    const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setIsDragOver(true);
    };

    const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
        if (!isInsideEditor(event.relatedTarget)) setIsDragOver(false);
    };

    const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setIsDragOver(false);
        for (const file of droppedImages(event.dataTransfer)) {
            const validation = validateImageFile(file);
            if (!validation.valid) {
                setUploadError(validation.error || '유효하지 않은 이미지입니다.');
                continue;
            }
            try {
                setUploadError('');
                insertImage(await imageSource(file), file.name);
            } catch (err: unknown) {
                setUploadError('이미지 업로드 실패: ' + errorMessage(err, '이미지 업로드 실패'));
            }
        }
    };

    const imageSource = async (file: File): Promise<string> => {
        const compressed = await compressImage(file);
        return token ? uploadImageToServer(compressed, token) : readAsDataUrl(compressed);
    };

    return (
        <div
            className={`block-editor ${isDragOver ? 'drag-over' : ''}`}
            ref={containerRef}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            {uploadError && (
                <div className="block-upload-error" role="alert">
                    {uploadError}
                    <button className="block-upload-error-close" onClick={() => setUploadError('')} aria-label="오류 닫기">×</button>
                </div>
            )}
            {blocks.map((block, index) => {
                const isActive = activeIndex === index;
                const activeImage = isActive ? parseImageLine(block.raw) : null;
                const setElement = (element: BlockElement | null) => { blockElements.current[index] = element; };
                return (
                    <div key={block.id} className={`block-wrapper ${isActive ? 'active' : ''}`}>
                        {activeImage ? (
                            <ImageBlockEditor
                                image={activeImage}
                                focusRef={setElement}
                                onResize={(width) => handleImageResize(index, width)}
                                onBlur={(event) => deactivateOnBlur(event, index)}
                            />
                        ) : isActive ? (
                            <textarea
                                ref={setElement}
                                className="block-textarea"
                                value={block.raw}
                                onChange={(event) => handleInput(event, index)}
                                onKeyDown={(event) => handleKeyDown(event, index)}
                                onBlur={(event) => deactivateOnBlur(event, index)}
                                placeholder="내용을 입력하세요..."
                                rows={1}
                            />
                        ) : (
                            <div
                                className="block-rendered md-body"
                                onClick={() => setActiveIndex(index)}
                                dangerouslySetInnerHTML={{ __html: sanitizedBlockHtml(block.raw, katex) }}
                            />
                        )}
                    </div>
                );
            })}
            <div className="block-empty-area" onClick={handleEmptyAreaClick}>
                {blocks.length === 0 && (
                    <span className="block-placeholder">여기를 클릭하여 글을 작성하세요...</span>
                )}
            </div>
        </div>
    );
});

export default BlockEditor;

function initBlocks(content: string): EditorBlock[] {
    const parsed = content.trim() ? parseBlocks(content) : [];
    return parsed.length > 0 ? parsed.map(block => newBlock(block.raw)) : [newBlock('')];
}

function newBlock(raw: string): EditorBlock {
    return { id: crypto.randomUUID(), raw };
}

function autoResize(textarea: HTMLTextAreaElement): void {
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';
}

function withBlockReplaced(blocks: EditorBlock[], index: number, raw: string): EditorBlock[] {
    return blocks.map((block, position) => position === index ? { ...block, raw } : block);
}

function selectAfterRender(textarea: HTMLTextAreaElement, start: number, end: number): void {
    requestAnimationFrame(() => {
        textarea.focus();
        textarea.selectionStart = start;
        textarea.selectionEnd = end;
    });
}

function withBlockInserted(blocks: EditorBlock[], at: number, raw: string): EditorBlock[] {
    return [...blocks.slice(0, at), newBlock(raw), ...blocks.slice(at)];
}

function withBlockSplit(blocks: EditorBlock[], index: number, head: string, tail: string): EditorBlock[] {
    return withBlockInserted(withBlockReplaced(blocks, index, head), index + 1, tail);
}

function withBlockMerged(blocks: EditorBlock[], index: number): EditorBlock[] {
    const merged = withBlockReplaced(blocks, index - 1, blocks[index - 1].raw + blocks[index].raw);
    return [...merged.slice(0, index), ...merged.slice(index + 1)];
}

function isCodeBlock(raw: string): boolean {
    return raw.trimStart().startsWith('```');
}

function isOnTrailingEmptyLine(raw: string, cursor: number): boolean {
    if (cursor !== raw.length) return false;
    const lines = raw.split('\n');
    return lines.length > 1 && lines[lines.length - 1].trim() === '';
}

function withoutLastLine(raw: string): string {
    return raw.split('\n').slice(0, -1).join('\n');
}

function isCursorAtStart(textarea: HTMLTextAreaElement): boolean {
    return textarea.selectionStart === 0 && textarea.selectionEnd === 0;
}

function droppedImages(dataTransfer: DataTransfer): File[] {
    return Array.from(dataTransfer.files).filter(file => file.type.startsWith('image/'));
}

function readAsDataUrl(file: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}

function sanitizedBlockHtml(raw: string, katex: KatexRenderer | null): string {
    if (raw.trim() === '') {
        return '<p class="block-empty-text">&nbsp;</p>';
    }
    return DOMPurify.sanitize(parseBlocks(raw).map(block => renderBlock(block, katex)).join('\n'));
}
