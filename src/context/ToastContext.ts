import { createContext } from 'react';
import type { ToastApi } from '../lib/notify';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
    id: string;
    type: ToastType;
    message: string;
    createdAt: number;
    duration: number;
}

export interface ToastContextValue {
    toasts: ToastItem[];
    toast: ToastApi;
}

const noopApi: ToastApi = {
    success: () => '',
    error: () => '',
    info: () => '',
    dismiss: () => {},
    dismissAll: () => {},
};

export const ToastContext = createContext<ToastContextValue>({
    toasts: [],
    toast: noopApi,
});
