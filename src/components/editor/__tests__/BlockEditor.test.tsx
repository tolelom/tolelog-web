import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, act, waitFor } from '@testing-library/react';
import { StrictMode, useRef } from 'react';
import BlockEditor, { type BlockEditorHandle, type InsertImage } from '../BlockEditor';

vi.mock('../../../features/images/imageUpload', () => ({
    validateImageFile: () => ({ valid: true }),
    compressImage: async (file: File) => file,
    uploadImageToServer: async () => '/uploads/dropped.png',
}));

function Harness({
    content,
    onChange,
    expose,
}: {
    content: string;
    onChange: (v: string) => void;
    expose?: (ref: React.RefObject<BlockEditorHandle | null>) => void;
}) {
    const ref = useRef<BlockEditorHandle | null>(null);
    if (expose) expose(ref);
    return <BlockEditor ref={ref} content={content} onChange={onChange} token={null} />;
}

describe('BlockEditor', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('초기 content를 여러 블록(div)으로 렌더한다', () => {
        const { container } = render(<Harness content={'# A\n\n# B'} onChange={() => {}} />);
        const blockDivs = container.querySelectorAll('.block-rendered');
        expect(blockDivs.length).toBeGreaterThanOrEqual(2);
    });

    it('블록을 클릭해 활성화하면 textarea가 나타나고, 값을 바꾸면 onChange가 호출된다', () => {
        const onChange = vi.fn();
        const { container } = render(<Harness content="hello" onChange={onChange} />);
        const blockDiv = container.querySelector('.block-rendered') as HTMLElement;
        fireEvent.click(blockDiv);
        const ta = container.querySelector('textarea') as HTMLTextAreaElement;
        expect(ta).toBeTruthy();
        fireEvent.change(ta, { target: { value: 'world' } });
        expect(onChange).toHaveBeenCalled();
        const lastArg = onChange.mock.calls[onChange.mock.calls.length - 1][0];
        expect(lastArg).toContain('world');
    });

    it('textarea에 Enter를 누르면 블록이 분할되고 onChange가 호출된다', () => {
        const onChange = vi.fn();
        const { container } = render(<Harness content="one" onChange={onChange} />);
        const blockDiv = container.querySelector('.block-rendered') as HTMLElement;
        fireEvent.click(blockDiv);
        const ta = container.querySelector('textarea') as HTMLTextAreaElement;
        expect(ta).toBeTruthy();
        fireEvent.keyDown(ta, { key: 'Enter' });
        expect(onChange).toHaveBeenCalled();
    });

    it('ref.wrapSelection이 onChange를 새 content로 호출한다 (selection 없는 커서 삽입)', async () => {
        const onChange = vi.fn();
        let capturedRef: React.RefObject<BlockEditorHandle | null> | null = null;
        const { container } = render(
            <Harness content="hi" onChange={onChange} expose={(r) => { capturedRef = r; }} />
        );
        const blockDiv = container.querySelector('.block-rendered') as HTMLElement;
        await act(async () => {
            fireEvent.click(blockDiv);
        });
        const ta = container.querySelector('textarea') as HTMLTextAreaElement;
        expect(ta).toBeTruthy();
        await act(async () => {
            fireEvent.focus(ta);
            ta.setSelectionRange(0, 0);
        });
        onChange.mockClear();
        act(() => {
            capturedRef!.current!.wrapSelection('**', '**');
        });
        expect(onChange).toHaveBeenCalled();
        const lastArg = onChange.mock.calls[onChange.mock.calls.length - 1][0];
        expect(lastArg).toMatch(/\*\*/);
    });

    it('초기 content가 비어 있어도 에러 없이 렌더된다', () => {
        expect(() => render(<Harness content="" onChange={() => {}} />)).not.toThrow();
        const { container } = render(<Harness content="" onChange={() => {}} />);
        expect(container.querySelector('.block-editor')).toBeTruthy();
    });

    it('편집한 결과가 원래 내용과 같아도 이후 바깥에서 바꾼 내용(초안 복구 등)을 반영한다', () => {
        const onChange = vi.fn();
        const image = '![x](/a.png)';
        const { container, rerender, getByRole } = render(<Harness content={image} onChange={onChange} />);
        fireEvent.click(container.querySelector('.block-rendered') as HTMLElement);
        fireEvent.mouseDown(getByRole('button', { name: '원본' }));
        expect(onChange).toHaveBeenLastCalledWith(image);

        rerender(<Harness content="# 복구한 제목" onChange={onChange} />);
        expect(container.querySelector('textarea')).toHaveValue('# 복구한 제목');
    });

    function activateFirstBlock(container: HTMLElement): HTMLTextAreaElement {
        fireEvent.click(container.querySelector('.block-rendered') as HTMLElement);
        return container.querySelector('textarea') as HTMLTextAreaElement;
    }

    it('Ctrl+B 로 커서 자리에 굵게 표시를 넣는다', () => {
        const onChange = vi.fn();
        const { container } = render(<Harness content="hi" onChange={onChange} />);
        const ta = activateFirstBlock(container);
        ta.setSelectionRange(2, 2);
        fireEvent.keyDown(ta, { key: 'b', ctrlKey: true });
        expect(onChange).toHaveBeenLastCalledWith('hi****');
    });

    it('블록 맨 앞에서 Backspace 를 누르면 앞 블록과 합친다', () => {
        const onChange = vi.fn();
        const { container } = render(<Harness content={'one\n\ntwo'} onChange={onChange} />);
        fireEvent.click(container.querySelectorAll('.block-rendered')[1] as HTMLElement);
        const ta = container.querySelector('textarea') as HTMLTextAreaElement;
        ta.setSelectionRange(0, 0);
        fireEvent.keyDown(ta, { key: 'Backspace' });
        expect(onChange).toHaveBeenLastCalledWith('onetwo');
    });

    it('코드 블록 끝의 빈 줄에서 Enter 를 누르면 빈 줄을 지우고 새 블록으로 나간다', () => {
        const onChange = vi.fn();
        const { container } = render(<Harness content="x" onChange={onChange} />);
        const ta = activateFirstBlock(container);
        fireEvent.change(ta, { target: { value: '```js\ncode\n' } });
        ta.setSelectionRange(ta.value.length, ta.value.length);
        fireEvent.keyDown(ta, { key: 'Enter' });
        expect(onChange).toHaveBeenLastCalledWith('```js\ncode\n\n');
    });

    it('이미지 크기 조절 손잡이에서 화살표로 5%씩 줄인다', () => {
        const onChange = vi.fn();
        const { container, getByRole } = render(<Harness content="![x](/a.png){width=50%}" onChange={onChange} />);
        fireEvent.click(container.querySelector('.block-rendered') as HTMLElement);
        fireEvent.keyDown(getByRole('slider', { name: '이미지 크기 조절' }), { key: 'ArrowLeft' });
        expect(onChange).toHaveBeenLastCalledWith('![x](/a.png){width=45%}');
    });

    it('한 번 고치면 부모에게 바뀐 내용을 한 번만 알린다 (StrictMode 에서도)', () => {
        const onChange = vi.fn();
        const { container } = render(<StrictMode><Harness content="hello" onChange={onChange} /></StrictMode>);
        const textarea = activateFirstBlock(container);
        onChange.mockClear();
        fireEvent.change(textarea, { target: { value: 'world' } });
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenLastCalledWith('world');
    });

    it('비어 있는 첫 블록에서 Backspace 를 누르면 그 블록을 지운다', () => {
        const onChange = vi.fn();
        const { container } = render(<Harness content="x" onChange={onChange} />);
        const textarea = activateFirstBlock(container);
        fireEvent.change(textarea, { target: { value: '' } });
        fireEvent.keyDown(textarea, { key: 'Enter' });
        const blocks = container.querySelectorAll('.block-wrapper');
        expect(blocks).toHaveLength(2);
        fireEvent.click(container.querySelector('.block-rendered') as HTMLElement);
        fireEvent.keyDown(container.querySelector('textarea') as HTMLTextAreaElement, { key: 'Backspace' });
        expect(container.querySelectorAll('.block-wrapper')).toHaveLength(1);
    });

    it('블록 끝에서 아래 화살표, 처음에서 위 화살표로 이웃 블록을 연다', () => {
        const { container } = render(<Harness content={'one\n\ntwo'} onChange={() => {}} />);
        const first = activateFirstBlock(container);
        first.setSelectionRange(first.value.length, first.value.length);
        fireEvent.keyDown(first, { key: 'ArrowDown' });
        const second = container.querySelector('textarea') as HTMLTextAreaElement;
        expect(second.value).toBe('two');
        second.setSelectionRange(0, 0);
        fireEvent.keyDown(second, { key: 'ArrowUp' });
        expect((container.querySelector('textarea') as HTMLTextAreaElement).value).toBe('one');
    });

    it('빈 영역을 누르면 마지막 블록이 비었으면 그 블록을, 아니면 새 블록을 연다', () => {
        const onChange = vi.fn();
        const { container } = render(<Harness content="one" onChange={onChange} />);
        fireEvent.click(container.querySelector('.block-empty-area') as HTMLElement);
        expect(onChange).toHaveBeenLastCalledWith('one\n\n');
        expect(container.querySelectorAll('.block-wrapper')).toHaveLength(2);
        onChange.mockClear();
        fireEvent.click(container.querySelector('.block-empty-area') as HTMLElement);
        expect(onChange).not.toHaveBeenCalled();
        expect(container.querySelectorAll('.block-wrapper')).toHaveLength(2);
    });

    it('이미지를 넣으면 열려 있는 블록 바로 뒤에 이미지 줄을 더한다', () => {
        const onChange = vi.fn();
        const imageInsertRef: React.MutableRefObject<InsertImage | null> = { current: null };
        const { container } = render(<BlockEditor content={'one\n\ntwo'} onChange={onChange} onImageInsert={imageInsertRef} token={null} />);
        fireEvent.click(container.querySelector('.block-rendered') as HTMLElement);
        act(() => imageInsertRef.current?.('/a.png', 'a.png'));
        expect(onChange).toHaveBeenLastCalledWith('one\n\n![a.png](/a.png)\n\ntwo');
    });

    it('끌어다 놓은 이미지를 올리고 그 주소로 이미지 줄을 더한다', async () => {
        const onChange = vi.fn();
        const { container } = render(<BlockEditor content="one" onChange={onChange} token="T" />);
        const image = new File(['x'], 'drop.png', { type: 'image/png' });
        fireEvent.drop(container.querySelector('.block-editor') as HTMLElement, { dataTransfer: { files: [image] } });
        await waitFor(() => expect(onChange).toHaveBeenLastCalledWith('one\n\n![drop.png](/uploads/dropped.png)'));
    });

    it('블록을 그릴 때 javascript: 링크를 걷어 낸다', () => {
        const { container } = render(<Harness content="[click](javascript:alert(1))" onChange={() => {}} />);
        const link = container.querySelector('.block-rendered a');
        expect(link).not.toBeNull();
        expect(link?.getAttribute('href') ?? '').not.toMatch(/^javascript:/);
    });
});

