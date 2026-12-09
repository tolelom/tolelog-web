import React, { useRef, useState, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { validateImageFile, compressImage, uploadImageToServer } from '../../features/images/imageUpload';
import { captureException } from '../../lib/errorReporting';
import { errorMessage } from '../../lib/errorMessage';
import './ImageUploadButton.css';

interface ImageUploadButtonProps {
    onImageInsert?: (url: string, fileName: string) => void;
}

export default function ImageUploadButton({ onImageInsert }: ImageUploadButtonProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string>('');
    const { token } = useContext(AuthContext);

    const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const validation = validateImageFile(file);
        if (!validation.valid) {
            setError(validation.error ?? '유효하지 않은 이미지입니다.');
            return;
        }
        if (!token) {
            setError('로그인이 필요합니다.');
            return;
        }

        setError('');
        setIsLoading(true);
        try {
            const imageUrl = await uploadImageToServer(await compressImage(file), token);
            onImageInsert?.(imageUrl, file.name);
            if (fileInputRef.current) fileInputRef.current.value = '';
        } catch (err: unknown) {
            setError(errorMessage(err, '이미지 업로드 중 오류가 발생했습니다.'));
            captureException(err, { source: 'ImageUploadButton' });
        } finally {
            setIsLoading(false);
        }
    };

    const handleClick = () => {
        fileInputRef.current?.click();
    };

    return (
        <div className="image-upload-button">
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                style={{ display: 'none' }}
            />
            <button
                type="button"
                className="image-btn"
                onClick={handleClick}
                disabled={isLoading}
                title="이미지 업로드 (Ctrl+G / ⌘+G)"
            >
                {isLoading ? (
                    <>
                        <span className="spinner-small"></span>
                        업로드중...
                    </>
                ) : (
                    <>
                        {"🖼 이미지 추가"}
                    </>
                )}
            </button>
            {error && <div className="image-error">{error}</div>}
        </div>
    );
}
