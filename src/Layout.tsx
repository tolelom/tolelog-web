import { Suspense } from 'react';
import { Outlet, ScrollRestoration } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider } from './context/AuthProvider';
import { ThemeProvider } from './context/ThemeProvider';
import { ToastProvider } from './context/ToastProvider';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar';
import './App.css';

export default function Layout() {
    return (
        <HelmetProvider>
            <ErrorBoundary>
                <ThemeProvider>
                    <ToastProvider>
                        <AuthProvider>
                            <Navbar />
                            <Suspense fallback={<div className="page-loading"><div className="spinner" /><p>로딩 중...</p></div>}>
                                <Outlet />
                            </Suspense>
                            <ScrollRestoration />
                        </AuthProvider>
                    </ToastProvider>
                </ThemeProvider>
            </ErrorBoundary>
        </HelmetProvider>
    );
}
