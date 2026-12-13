import { ViteReactSSG } from 'vite-react-ssg';
import './index.css';
import { routes } from './App';
import { initErrorReporting } from './lib/errorReporting';
import { createHydratingRouter } from './lib/hydratingRouter';

if (typeof window !== 'undefined') {
    initErrorReporting();
}

export const createRoot = ViteReactSSG({ routes, customCreateRouter: createHydratingRouter });
