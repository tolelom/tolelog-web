import type { ChangeEvent } from 'react';
import type { SaveStatus } from '../../hooks/useAutoSave';

const SAVE_STATUS_VIEW: Record<SaveStatus, { className: string; label: string }> = {
    saving: { className: 'saving', label: '저장 중...' },
    saved: { className: 'saved', label: '✓ 저장됨' },
    error: { className: 'error', label: '✗ 저장 실패' },
};

interface EditorActionsProps {
    isPublic: boolean;
    saveStatus: SaveStatus;
    isSaving: boolean;
    isEditMode: boolean;
    isEditingDraft: boolean;
    onChange: (event: ChangeEvent<HTMLInputElement>) => void;
    onCancel: () => void;
    onSave: () => void;
    onSaveDraft: () => void;
}

export default function EditorActions({
    isPublic,
    saveStatus,
    isSaving,
    isEditMode,
    isEditingDraft,
    onChange,
    onCancel,
    onSave,
    onSaveDraft,
}: EditorActionsProps) {
    return (
        <div className="button-section">
            <div className="left-content">
                <label className="toggle-switch">
                    <input
                        type="checkbox"
                        name="is_public"
                        checked={isPublic}
                        onChange={onChange}
                    />
                    <span className="toggle-slider"></span>
                    <span className="toggle-label">
                        {isPublic ? '공개' : '비공개'}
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
                    onClick={onCancel}
                    disabled={isSaving}
                >
                    취소
                </button>
                {isEditingDraft ? (
                    <>
                        <button
                            type="button"
                            className="cancel-button"
                            onClick={onSaveDraft}
                            disabled={isSaving}
                        >
                            임시저장
                        </button>
                        <button
                            type="button"
                            className="save-button"
                            onClick={onSave}
                            disabled={isSaving}
                        >
                            발행
                        </button>
                    </>
                ) : (
                    <button
                        type="button"
                        className="save-button"
                        onClick={onSave}
                        disabled={isSaving}
                    >
                        {publishLabel(isEditMode, isSaving)}
                    </button>
                )}
            </div>
        </div>
    );
}

function publishLabel(isEditMode: boolean, isSaving: boolean): string {
    if (isEditMode) return isSaving ? '수정 중...' : '수정 완료';
    return isSaving ? '저장 중...' : '글 발행';
}
