import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import { initTheme } from '../shared/lib/theme';
import { ErrorBoundary } from '../shared/ui/ErrorBoundary';
import { RemoteGate } from '../adapters/driving/react/auth';
import App from './App.tsx';
import './index.css';

initTheme();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <RemoteGate>
      <App />
    </RemoteGate>
    <Toaster position="bottom-right" richColors closeButton />
  </ErrorBoundary>
);
