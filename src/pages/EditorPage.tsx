import { useState, useContext, useEffect, useRef, ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { POST_API, SERIES_API } from '../lib/api';
import { STORAGE_KEYS } from '../lib/constants';
import { invalidatePostCaches } from '../lib/api/cache';
import { errorMessage } from '../lib/errorMessage';
import { postLimitError } from '../features/posts/validation';
import { useAutoSave, type SaveStatus, type PostFormData, type DraftData } from '../hooks/useAutoSave';
import { useToast } from '../hooks/useToast';
import { useReturnFocus } from '../hooks/useReturnFocus';
import { useKatexReady } from '../hooks/useKatexReady';
import { useLatestRef } from '../hooks/useLatestRef';
import { useServerDraft } from '../hooks/useServerDraft';
import PageMeta from '../components/PageMeta';
import { postPath } from '../features/posts/slug';
import BlockEditor, { type BlockEditorHandle, type InsertImage } from '../components/editor/BlockEditor';
import TagAutocompleteInput from '../components/editor/TagAutocompleteInput';
import EditorToolbar from '../components/editor/EditorToolbar';
import PreviewModal from '../components/editor/PreviewModal';
import DraftRestorePrompt from '../components/editor/DraftRestorePrompt';
import { FORMAT_MARKS, type FormatType } from '../features/markdown';
import type { ApiError } from '../lib/api/client';
import type { Post, Series } from '../types';
import 'highlight.js/styles/atom-one-dark.css';
import './EditorPage.css';

const EMPTY_FORM: PostFormData = { title: '', content: '', is_public: true, tags: '' };
const NAVIGATE_AFTER_SAVE_MS = 800;
const UNTITLED = '제목 없음';

const SAVE_STATUS_VIEW: Record<SaveStatus, { className: string; label: string }> = {
    saving: { className: 'saving', label: '저장 중...' },
    saved: { className: 'saved', label: '✓ 저장됨' },
    error: { className: 'error', label: '✗ 저장 실패' },
};

export default function EditorPage() {
    const { postId } = useParams<{ postId: string }>();
    return <PostEditor key={postId ?? 'new'} postId={postId} />;
}

function PostEditor({ postId }: { postId: string | undefined }) {
    const navigate = useNavigate();
    const { token, userId } = useContext(AuthContext);
    const tokenRef = useLatestRef(token);
    const { toast } = useToast();
    const imageInsertRef = useRef<InsertImage | null>(null);
    const editorRef = useRef<BlockEditorHandle | null>(null);
    const [formData, setFormData] = useState<PostFormData>(EMPTY_FORM);
    const [baseline, setBaseline] = useState<PostFormData>(EMPTY_FORM);
    const [isSaving, setIsSaving] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(!!postId);
    const [error, setError] = useState<string>('');
    const [showRestorePrompt, setShowRestorePrompt] = useState<boolean>(false);
    const [draftInfo, setDraftInfo] = useState<DraftData | null>(null);
    const [userSeries, setUserSeries] = useState<Series[]>([]);
    const [selectedSeriesId, setSelectedSeriesId] = useState<string>('');
    const [loadedSeriesId, setLoadedSeriesId] = useState<string>('');
    const [showPreview, setShowPreview] = useState<boolean>(false);
    const isEditMode = !!postId;
    const [loadedStatus, setLoadedStatus] = useState<string | undefined>(undefined);
    const isEditingDraft = isEditMode && loadedStatus === 'draft';

    useReturnFocus(showRestorePrompt);
    useReturnFocus(showPreview);
    useKatexReady();

    useEffect(() => {
        if (!userId) return;
        const controller = new AbortController();
        SERIES_API.getUserSeries(userId, { signal: controller.signal, token })
            .then(response => { if (response.status === 'success') setUserSeries(response.data || []); })
            .catch((err) => console.warn('editor: failed to load user series:', err));
        return () => controller.abort();
    }, [userId, token]);

    const { serverSaveOptions, beginPublish, cancelPublish } = useServerDraft(token, !isEditMode);

    const draftKey = isEditMode ? `${STORAGE_KEYS.DRAFT_EDIT}:${postId}` : STORAGE_KEYS.DRAFT;
    const { saveStatus, loadDraft, clearDraft, hasDraft, getFormattedSaveTime } = useAutoSave(formData, draftKey, serverSaveOptions, baseline);

    useEffect(() => {
        const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
            if (formData.title || formData.content) {
                event.preventDefault();
            }
        };
        window.addEventListener('beforeunload', warnBeforeLeaving);
        return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
    }, [formData.title, formData.content]);

    useEffect(() => {
        const offerDraftRestore = () => {
            if (!hasDraft()) return;
            setDraftInfo(loadDraft());
            setShowRestorePrompt(true);
        };
        const showPost = (post: Post) => {
            if (userId && post.user_id !== userId) {
                navigate(postPath(post), { replace: true });
                return;
            }
            const loaded = toFormData(post);
            setFormData(loaded);
            setBaseline(loaded);
            setLoadedStatus(post.status);
            if (post.series) {
                const seriesId = String(post.series.series_id);
                setSelectedSeriesId(seriesId);
                setLoadedSeriesId(seriesId);
            }
            offerDraftRestore();
        };

        if (!postId) {
            offerDraftRestore();
            setIsLoading(false);
            return;
        }
        const controller = new AbortController();
        setIsLoading(true);
        POST_API.getPost(postId, { signal: controller.signal, token: tokenRef.current ?? undefined })
            .then(response => {
                if (response.status === 'success') showPost(response.data);
                else setError('글을 불러올 수 없습니다.');
            })
            .catch((err: unknown) => {
                if (err instanceof Error && err.name === 'AbortError') return;
                setError(errorMessage(err, '글 불러오기에 실패했습니다.'));
            })
            .finally(() => setIsLoading(false));
        return () => controller.abort();
    }, [postId, hasDraft, loadDraft, navigate, userId, tokenRef]);

    const handleRestoreDraft = () => {
        if (draftInfo) setFormData(toFormData(draftInfo));
        setShowRestorePrompt(false);
    };

    const handleDiscardDraft = () => {
        clearDraft();
        setShowRestorePrompt(false);
        setDraftInfo(null);
    };

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = event.target;
        setFormData(previous => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleContentChange = (content: string) => {
        setFormData(previous => ({ ...previous, content }));
    };

    const handleImageInsert: InsertImage = (src, fileName) => {
        imageInsertRef.current?.(src, fileName);
    };

    const handleFormat = (type: FormatType) => {
        editorRef.current?.wrapSelection(...FORMAT_MARKS[type]);
    };

    const handleSave = async () => {
        const problem = publishProblem(formData);
        if (problem) {
            setError(problem);
            return;
        }
        const authToken = requireLogin();
        if (!authToken) return;

        setIsSaving(true);
        setError('');
        const serverDraftId = await beginPublish();
        try {
            const savedPostId = await savePost(postId ?? serverDraftId, authToken);
            if (savedPostId) await syncSeries(savedPostId, authToken);
            invalidatePostCaches();
            finishSave(savedPostId);
        } catch (err: unknown) {
            cancelPublish();
            if (leaveOnExpiredSession(err)) return;
            showSaveFailure(errorMessage(err, '글 저장에 실패했습니다'));
            setIsSaving(false);
        }
    };

    const handleSaveDraft = async () => {
        if (!postId) return;
        const problem = draftProblem(formData);
        if (problem) {
            setError(problem);
            return;
        }
        const authToken = requireLogin();
        if (!authToken) return;

        setIsSaving(true);
        setError('');
        try {
            await POST_API.saveDraft(postId, formData.title.trim() || UNTITLED, formData.content, formData.tags, authToken, formData.is_public);
            setBaseline(formData);
            clearDraft();
            toast.success('임시저장했습니다');
        } catch (err: unknown) {
            if (leaveOnExpiredSession(err)) return;
            showSaveFailure(errorMessage(err, '임시저장에 실패했습니다'));
        } finally {
            setIsSaving(false);
        }
    };

    const requireLogin = (): string | null => {
        if (token) return token;
        setError('로그인이 필요합니다');
        navigate('/login');
        return null;
    };

    const savePost = async (targetPostId: string | number | null, authToken: string): Promise<number | undefined> => {
        const { title, content, is_public: isPublic, tags } = formData;
        const response = targetPostId
            ? await POST_API.updatePost(targetPostId, title, content, isPublic, authToken, tags)
            : await POST_API.createPost(title, content, isPublic, authToken, tags);
        if (response.status !== 'success') throw new Error('글 저장에 실패했습니다');
        return targetPostId ? Number(targetPostId) : response.data?.id;
    };

    const syncSeries = async (savedPostId: number, authToken: string) => {
        try {
            if (selectedSeriesId) {
                await SERIES_API.addPost(selectedSeriesId, savedPostId, 0, authToken);
            } else if (loadedSeriesId) {
                await SERIES_API.removePost(loadedSeriesId, savedPostId, authToken);
            }
        } catch (err: unknown) {
            const reason = errorMessage(err, '');
            toast.error(`글은 저장했지만 시리즈에 반영하지 못했습니다${reason ? `: ${reason}` : ''}`);
        }
    };

    const finishSave = (savedPostId: number | undefined) => {
        toast.success(isEditingDraft ? '글을 발행했습니다' : isEditMode ? '글이 수정되었습니다' : '글이 저장되었습니다');
        clearDraft();
        const savedPath = savedPostId ? postPath({ id: savedPostId, title: formData.title }) : '/';
        setTimeout(() => navigate(savedPath), NAVIGATE_AFTER_SAVE_MS);
    };

    const leaveOnExpiredSession = (err: unknown): boolean => {
        if ((err as ApiError).status !== 401) return false;
        navigate('/login');
        return true;
    };

    const showSaveFailure = (message: string) => {
        toast.error(message);
        setError(message);
    };

    const handleCancel = () => {
        navigate(postId ? postPath({ id: Number(postId), title: formData.title }) : '/');
    };

    if (isLoading) {
        return (
            <div className="editor-page">
                <div className="loading-spinner">
                    <div className="spinner"></div>
                    <p>글을 불러오는 중...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="editor-page">
            <PageMeta title={isEditMode ? '글 수정' : '새 글 작성'} noindex />
            {showRestorePrompt && draftInfo && (
                <DraftRestorePrompt
                    isEditMode={isEditMode}
                    savedAgo={getFormattedSaveTime()}
                    onRestore={handleRestoreDraft}
                    onDiscard={handleDiscardDraft}
                />
            )}

            {error && <div className="error-message">{error}</div>}

            <form className="editor-form" onSubmit={(event) => event.preventDefault()}>
                <div className="title-section">
                    <input
                        type="text"
                        id="title"
                        name="title"
                        value={formData.title}
                        onChange={handleChange}
                        placeholder="글 제목을 입력하세요..."
                        className="title-input"
                    />
                </div>

                <TagAutocompleteInput
                    value={formData.tags}
                    onChange={(tags) => setFormData(previous => ({ ...previous, tags }))}
                />

                {userSeries.length > 0 && (
                    <div className="series-section">
                        <select
                            className="series-select"
                            value={selectedSeriesId}
                            onChange={(event) => setSelectedSeriesId(event.target.value)}
                        >
                            <option value="">시리즈 없음</option>
                            {userSeries.map(series => (
                                <option key={series.id} value={String(series.id)}>{series.title}</option>
                            ))}
                        </select>
                    </div>
                )}

                <EditorToolbar
                    onFormat={handleFormat}
                    onImageInsert={handleImageInsert}
                    onPreview={() => setShowPreview(true)}
                    previewDisabled={!formData.content.trim()}
                />

                <BlockEditor
                    ref={editorRef}
                    content={formData.content}
                    onChange={handleContentChange}
                    onImageInsert={imageInsertRef}
                    token={token}
                />

                <div className="button-section">
                    <div className="left-content">
                        <label className="toggle-switch">
                            <input
                                type="checkbox"
                                name="is_public"
                                checked={formData.is_public}
                                onChange={handleChange}
                            />
                            <span className="toggle-slider"></span>
                            <span className="toggle-label">
                                {formData.is_public ? '공개' : '비공개'}
                            </span>
                        </label>
                        <div className="save-indicator">
                            <span className={`save-status ${SAVE_STATUS_VIEW[saveStatus].className}`}>
                                {SAVE_STATUS_VIEW[saveStatus].label}
                            </span>
                        </div>
                    </div>
                    <div className="button-group">
                        <button
                            type="button"
                            className="cancel-button"
                            onClick={handleCancel}
                            disabled={isSaving}
                        >
                            취소
                        </button>
                        {isEditingDraft ? (
                            <>
                                <button
                                    type="button"
                                    className="cancel-button"
                                    onClick={handleSaveDraft}
                                    disabled={isSaving}
                                >
                                    임시저장
                                </button>
                                <button
                                    type="button"
                                    className="save-button"
                                    onClick={handleSave}
                                    disabled={isSaving}
                                >
                                    발행
                                </button>
                            </>
                        ) : (
                            <button
                                type="button"
                                className="save-button"
                                onClick={handleSave}
                                disabled={isSaving}
                            >
                                {isSaving ? (isEditMode ? '수정 중...' : '저장 중...') : (isEditMode ? '수정 완료' : '글 발행')}
                            </button>
                        )}
                    </div>
                </div>
            </form>

            {showPreview && (
                <PreviewModal
                    title={formData.title}
                    content={formData.content}
                    tags={formData.tags}
                    onClose={() => setShowPreview(false)}
                />
            )}
        </div>
    );
}

function toFormData(source: Pick<PostFormData, 'title' | 'content' | 'is_public'> & { tags?: string | null }): PostFormData {
    return { title: source.title, content: source.content, is_public: source.is_public, tags: source.tags || '' };
}

function publishProblem(form: PostFormData): string | null {
    if (!form.title.trim()) return '제목을 입력해주세요';
    return draftProblem(form);
}

function draftProblem(form: PostFormData): string | null {
    if (!form.content.trim()) return '내용을 입력해주세요';
    return postLimitError(form);
}
