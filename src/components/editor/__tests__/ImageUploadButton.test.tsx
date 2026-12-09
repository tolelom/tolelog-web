import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import ImageUploadButton from '../ImageUploadButton';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import * as imageUpload from '../../../features/images/imageUpload';

vi.mock('../../../features/images/imageUpload', () => ({
    validateImageFile: vi.fn(() => ({ valid: true })),
    compressImage: vi.fn(async (f: File) => f),
    uploadImageToServer: vi.fn(),
}));

function makeFile(): File {
    return new File(['(binary)'], 'pic.png', { type: 'image/png' });
}

describe('ImageUploadButton', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(imageUpload.validateImageFile).mockReturnValue({ valid: true });
        vi.mocked(imageUpload.compressImage).mockImplementation(async (f: File) => f);
    });

    it('업로드 실패 시 인라인 에러를 표시하고 onImageInsert는 호출되지 않는다', async () => {
        vi.mocked(imageUpload.uploadImageToServer).mockRejectedValueOnce(new Error('서버 오류'));
        const onImageInsert = vi.fn();

        const { container } = renderWithProviders(
            <ImageUploadButton onImageInsert={onImageInsert} />,
            { authValue: { token: 'T' } }
        );
        const input = container.querySelector('input[type="file"]') as HTMLInputElement;
        fireEvent.change(input, { target: { files: [makeFile()] } });

        expect(await screen.findByText('서버 오류')).toBeInTheDocument();
        expect(onImageInsert).not.toHaveBeenCalled();
    });

    it('로그인하지 않았으면 압축하기 전에 로그인이 필요하다고 알린다', async () => {
        const { container } = renderWithProviders(<ImageUploadButton onImageInsert={vi.fn()} />, { authValue: { token: null } });
        const input = container.querySelector('input[type="file"]') as HTMLInputElement;
        fireEvent.change(input, { target: { files: [makeFile()] } });

        expect(await screen.findByText('로그인이 필요합니다.')).toBeInTheDocument();
        expect(imageUpload.compressImage).not.toHaveBeenCalled();
    });

    it('올릴 수 없는 파일이면 압축하지 않고 이유를 알린다', async () => {
        vi.mocked(imageUpload.validateImageFile).mockReturnValue({ valid: false, error: '지원하지 않는 형식입니다.' });
        const { container } = renderWithProviders(<ImageUploadButton onImageInsert={vi.fn()} />, { authValue: { token: 'T' } });
        const input = container.querySelector('input[type="file"]') as HTMLInputElement;
        fireEvent.change(input, { target: { files: [makeFile()] } });

        expect(await screen.findByText('지원하지 않는 형식입니다.')).toBeInTheDocument();
        expect(imageUpload.compressImage).not.toHaveBeenCalled();
    });

    it('업로드 성공 시 onImageInsert를 fullUrl과 파일명으로 호출한다', async () => {
        vi.mocked(imageUpload.uploadImageToServer).mockResolvedValueOnce('https://api.example.com/uploads/abc.png');
        const onImageInsert = vi.fn();

        const { container } = renderWithProviders(
            <ImageUploadButton onImageInsert={onImageInsert} />,
            { authValue: { token: 'T' } }
        );
        const input = container.querySelector('input[type="file"]') as HTMLInputElement;
        fireEvent.change(input, { target: { files: [makeFile()] } });

        await waitFor(() => expect(onImageInsert).toHaveBeenCalled());
        const [fullUrl, fileName] = onImageInsert.mock.calls[0];
        expect(fullUrl).toBe('https://api.example.com/uploads/abc.png');
        expect(fileName).toBe('pic.png');
    });
});
