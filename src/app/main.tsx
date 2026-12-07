import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import { initTheme } from '../shared/lib/theme';
import { ErrorBoundary } from '../shared/ui/ErrorBoundary';
import App from './App.tsx';
import './index.css';

initTheme();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
    <Toaster position="bottom-right" richColors closeButton />
  </ErrorBoundary>
);
